import deepEqual from 'fast-deep-equal';
import { delay } from '../utils/time-utils.ts';
import { useUser } from '../components/user-context.tsx';
import { hasUserPermission, type Permission } from '../domain/permissions.ts';
import { useRequest } from '../components/request-context.ts';
import { type RefObject, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LOADING_SPINNER_MINIMUM_PERIOD_IN_MILLISECONDS } from '../domain/constants.ts';
import { getCurrentQueryFromLocation, getCurrentUrlFromLocation, isBrowser } from './browser-helper.ts';

type Query = Record<string, string | undefined>;

// biome-ignore lint/suspicious/noExplicitAny: callbacks have any arguments
type AnyCallback = (...args: any[]) => unknown;

type Timeout = ReturnType<typeof setTimeout>;

export function useGetCurrentUrl() {
  const req = useRequest();
  return useMemo(() => () => (isBrowser() ? getCurrentUrlFromLocation() : req.originalUrl), [req]);
}

export function useInitialQuery(sanitize: (query: Query) => Query = x => x) {
  const request = useRequest();
  const sanitizeRef = useRef(sanitize);
  return useMemo(() => {
    const rawQuery: Query = isBrowser() ? getCurrentQueryFromLocation() : request.query;
    return sanitizeRef.current(rawQuery);
  }, [request, sanitizeRef]);
}

export function usePermission(permissionToCheck: Permission) {
  const user = useUser();

  return useMemo(() => hasUserPermission(user, permissionToCheck), [permissionToCheck, user]);
}

export function useReloadPersistedWindow() {
  const handlePageShow = (event: PageTransitionEvent) => {
    if (event.persisted) {
      // Only Firefox knows the argument (load everything from the server), so the DOM types do not have it
      (window.location as unknown as { reload(forceGet: boolean): void }).reload(true);
    }
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: ESLint's exhaustive-deps counts functions without captured values as stable; Biome does not
  useEffect(() => {
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, []);
}

function cancelTimeout(timeout: RefObject<Timeout | null>) {
  timeout.current && clearTimeout(timeout.current);
  timeout.current = null;
}

function flushPendingArgs<A extends unknown[]>(
  pendingArgs: RefObject<A | null>,
  callback: RefObject<((...args: A) => unknown) | null>
) {
  pendingArgs.current && callback.current!(...pendingArgs.current);
  pendingArgs.current = null;
}

export function useDebouncedCallback<A extends unknown[]>(callback: (...args: A) => unknown, timeLimit = 250) {
  const lastPendingArgs = useRef<A | null>(null);
  const storedCallback = useRef<((...args: A) => unknown) | null>(null);
  const timeout = useRef<Timeout | null>(null);

  storedCallback.current = callback;

  useEffect(
    () => () => {
      cancelTimeout(timeout);
      flushPendingArgs(lastPendingArgs, storedCallback);
    },
    [timeLimit, storedCallback]
  );

  const debouncedCallback = useCallback(
    (...args: A) => {
      lastPendingArgs.current = args;
      cancelTimeout(timeout);
      timeout.current = setTimeout(() => {
        timeout.current = null;
        flushPendingArgs(lastPendingArgs, storedCallback);
      }, timeLimit);
    },
    [timeLimit, storedCallback]
  ) as ((...args: A) => void) & { flush: () => void };

  if (!debouncedCallback.flush) {
    debouncedCallback.flush = function flush() {
      cancelTimeout(timeout);
      flushPendingArgs(lastPendingArgs, storedCallback);
    };
  }

  return debouncedCallback;
}

export function useIsMounted() {
  const isMounted = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  return isMounted;
}

export function useOnComponentMounted(callback: () => unknown) {
  const [isCallbackCalled, setIsCallbackCalled] = useState(false);
  useEffect(() => {
    if (!isCallbackCalled) {
      callback();
      setIsCallbackCalled(true);
    }
  }, [callback, isCallbackCalled]);
}

export function useOnComponentUnmount(callback: () => void) {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;
  useEffect(() => () => callbackRef.current?.(), []);
}

export function useDedupedCallback<A extends unknown[]>(callback: (...args: A) => unknown): (...args: A) => void {
  const obj = useRef<{ callback?: (...args: A) => unknown; wrapper?: (...args: A) => void; lastValue?: A }>({});
  obj.current.callback = callback;

  if (!obj.current.wrapper) {
    obj.current.wrapper = (...args: A) => {
      if (!('lastValue' in obj.current) || !deepEqual(obj.current.lastValue, args)) {
        obj.current.lastValue = args;
        obj.current.callback!(...args);
      }
    };
  }
  return obj.current.wrapper;
}

export function useStableCallback<T extends AnyCallback>(callback: T | null | undefined) {
  const callbackRef = useRef<T | null | undefined>(undefined);
  callbackRef.current = callback;
  return useCallback((...args: Parameters<T>) => callbackRef.current?.(...args) as ReturnType<T>, [callbackRef]);
}

export function useScrollTopOffset() {
  const [topOffset, setTopOffset] = useState(0);

  const handleScroll = () => {
    setTopOffset(document.documentElement.scrollTop);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: ESLint's exhaustive-deps counts functions without captured values as stable; Biome does not
  useEffect(() => {
    setTopOffset(document.documentElement.scrollTop);
    window.addEventListener('scroll', handleScroll);

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return topOffset;
}

export function useLoadingState() {
  const [isLoading, setIsLoading] = useState(false);
  const [loadStartTimestamp, setLoadStartTimestamp] = useState<Date | null>(null);

  const setIsLoadingAfterMinimumPeriod = async (newIsLoadingValue: boolean) => {
    if (newIsLoadingValue) {
      setLoadStartTimestamp(new Date());
      setIsLoading(true);
    } else {
      const loadEndTimestamp = new Date();
      const remainingTimeFromMinimumPeriod = Math.max(
        Math.min(
          loadEndTimestamp.getTime() - (loadStartTimestamp?.getTime() ?? 0),
          LOADING_SPINNER_MINIMUM_PERIOD_IN_MILLISECONDS
        ),
        0
      );

      if (remainingTimeFromMinimumPeriod) {
        await delay(remainingTimeFromMinimumPeriod);
      }
      setIsLoading(false);
    }
  };

  return [isLoading, setIsLoadingAfterMinimumPeriod] as const;
}

export function useDebouncedFetchingState(initialValue: boolean, timeLimit = 250) {
  const [isFetching, setIsFetching] = useState(initialValue);

  const debouncedSetIsFetching = useDebouncedCallback(setIsFetching, timeLimit);

  const conditionallyDebouncedSetIsFetching = useCallback(
    (newIsLoading: boolean) => {
      if (newIsLoading === true) {
        setIsFetching(true);
      } else {
        debouncedSetIsFetching(false);
      }
    },
    [debouncedSetIsFetching]
  );

  return [isFetching, conditionallyDebouncedSetIsFetching] as const;
}

export function useIsFullscreenSupported() {
  const request = useRequest();
  const { isMobile, isSafari, version } = request.useragent;

  if (isMobile && isSafari) {
    const versionParts = version.split('.');
    const majorVersion = parseInt(versionParts[0], 10);
    const minorVersion = parseInt(versionParts[1], 10);

    return majorVersion > 17 || (majorVersion === 17 && minorVersion >= 2);
  }

  return true;
}

export function useIsIOS() {
  const request = useRequest();
  const { isiPhone, isiPad } = request.useragent;

  return isiPhone || isiPad;
}
