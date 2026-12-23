import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';

// A row of controls above a widget
export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="mb-4 flex flex-wrap items-center gap-3">{children}</div>;
}

// Preformatted output (a result as JSON, an event log), scrolled to its end when it grows
export function Output({ children, height = 'h-50' }: { children: ReactNode; height?: string }) {
  const ref = useRef<HTMLPreElement>(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.scrollTop = ref.current.scrollHeight;
    }
  }, [children]);
  return (
    <pre
      ref={ref}
      className={`${height} mb-4 overflow-auto rounded-sm border border-border bg-background-light p-2 text-xs`}
    >
      {children}
    </pre>
  );
}

// Collects the events of a component under test, with their time and arguments
export function useEventLog() {
  const [log, setLog] = useState('');
  const logEvent = useCallback((eventName: string, ...args: unknown[]) => {
    const details = args.length ? `: ${JSON.stringify(args.length > 1 ? args : args[0])}` : '';
    setLog(currentLog => `${currentLog}[${new Date().toISOString()}] ${eventName}${details}\n`);
  }, []);
  return { log, logEvent };
}

// JavaScript components infer their props from the default values, which is too narrow here (an optional callback
// defaults to noop, so a callback with arguments is rejected); the widgets use them untyped
export function untyped(component: unknown) {
  return component as ComponentType<Record<string, unknown>>;
}
