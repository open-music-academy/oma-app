import { useMemo } from 'react';
import type { ServiceClass } from '../common/di.ts';
import { ERROR_CODES } from '../domain/constants.ts';
import { useDialogs } from '../components/dialog-context.tsx';
import { useService } from '../components/container-context.ts';

export async function tryApiCallWithLoginFallback<T>({
  executeCall,
  onLoginRequired
}: {
  executeCall: () => T | Promise<T>;
  onLoginRequired: () => boolean | Promise<boolean>;
}) {
  try {
    return await executeCall();
  } catch (err) {
    if ((err as { code?: string } | null)?.code !== ERROR_CODES.sessionExpired) {
      throw err;
    }
  }

  const shouldRetry = await onLoginRequired();
  if (!shouldRetry) {
    throw Object.assign(new Error('Operation cancelled'), { code: ERROR_CODES.operationCancelled });
  }

  return executeCall();
}

type Dialogs = {
  reloginAfterSessionExpired(onOk: () => void, onCancel: () => void): void;
};

type AnyFunction = (...args: unknown[]) => unknown;

function handleLoginRequired(dialogs: Dialogs) {
  return new Promise<boolean>(resolve => {
    dialogs.reloginAfterSessionExpired(
      () => resolve(true),
      () => resolve(false)
    );
  });
}

function createFunctionProxy(func: AnyFunction, dialogs: Dialogs) {
  return new Proxy(func, {
    apply(target, thisArg, argumentsList) {
      return tryApiCallWithLoginFallback({
        executeCall: () => target.apply(thisArg, argumentsList),
        onLoginRequired: () => handleLoginRequired(dialogs)
      });
    }
  });
}

function createObjectProxy<T extends object>(obj: T, dialogs: Dialogs) {
  return new Proxy(obj, {
    get(target, key) {
      const value = target[key as keyof T];
      return typeof value === 'function' ? createFunctionProxy(value as AnyFunction, dialogs) : value;
    }
  });
}

export function useSessionAwareApiClient<T extends object>(clientType: ServiceClass<T>): T {
  const dialogs: Dialogs = useDialogs();
  const client: T = useService(clientType);
  const proxy = useMemo(() => createObjectProxy(client, dialogs), [client, dialogs]);
  return proxy;
}
