// Development only (D-072): the application's components, each on its own tab, in its common states and in a
// playground, and widgets to try out larger parts of the application. Served at /tests when NODE_ENV is "development"
// (tests-controller.js), for users with the permission to manage the setup; its own texts are not translated.
import React, { useState } from 'react';
import type { ReactNode } from 'react';
import JsPageTemplate from '../page-template.jsx';
import { Input } from '../input.tsx';
import { useRequest } from '../request-context.js';
import { TooltipProvider } from '../ui/tooltip.tsx';
import { pageTitleClassName } from '../utility-classes.ts';
import { RoomMediaContextProvider as JsRoomMediaContextProvider } from '../room-media-context.jsx';
import { Tabs as TabsPrimitive } from 'radix-ui';
import { TESTS_GROUPS } from './tests/entries.ts';

// PageTemplate and RoomMediaContextProvider are JavaScript: TypeScript infers their props from the default values
const PageTemplate = JsPageTemplate as unknown as React.ComponentType<{ children: ReactNode }>;
const RoomMediaContextProvider = JsRoomMediaContextProvider as unknown as React.ComponentType<{
  context: unknown;
  children: ReactNode;
}>;

type TestsProps = {
  initialState: { room: unknown; roomMediaContext: unknown };
};

const ALL_ENTRIES = TESTS_GROUPS.flatMap(group => group.entries);

function matchesFilter(filter: string, ...texts: string[]) {
  const normalizedFilter = filter.trim().toLowerCase();
  return !normalizedFilter || texts.some(text => text.toLowerCase().includes(normalizedFilter));
}

function Tests({ initialState }: TestsProps) {
  const request = useRequest() as { query: Record<string, string | undefined> };
  const [activeKey, setActiveKey] = useState(() => {
    const requestedKey = request.query.tab;
    return ALL_ENTRIES.some(entry => entry.key === requestedKey) ? (requestedKey as string) : ALL_ENTRIES[0].key;
  });
  const [filter, setFilter] = useState('');

  const handleActiveKeyChange = (newKey: string) => {
    setActiveKey(newKey);
    const url = new URL(window.document.location.href);
    url.searchParams.set('tab', newKey);
    window.history.replaceState(null, '', url.href);
  };

  const visibleGroups = TESTS_GROUPS.map(group => ({
    ...group,
    entries: group.entries.filter(entry => matchesFilter(filter, entry.title, group.title))
  })).filter(group => group.entries.length);

  return (
    <RoomMediaContextProvider context={initialState.roomMediaContext}>
      <PageTemplate>
        <TooltipProvider>
          <div className="TestsPage w-full">
            <h1 className={pageTitleClassName}>Tests</h1>
            {/* Radix' tabs, not ui/tabs.tsx: its rules for vertical tabs match every Tabs inside a vertical one, so the
                samples' tabs would be vertical too. Only the list has a data-slot (shadcn/ui's base styles); the
                panels keep the browser's defaults, as the application's pages do */}
            <TabsPrimitive.Root
              orientation="vertical"
              value={activeKey}
              onValueChange={handleActiveKeyChange}
              className="flex flex-row items-start gap-8 phone:flex-col"
            >
              {/* Below the application's header, which is fixed at the top once the page scrolls */}
              <nav className="sticky top-28 flex max-h-[calc(100vh-8rem)] w-56 shrink-0 flex-col gap-2 phone:static phone:max-h-80 phone:w-full">
                <Input
                  allowClear
                  placeholder="Filter"
                  aria-label="Filter"
                  value={filter}
                  onChange={event => setFilter(event.target.value)}
                />
                <TabsPrimitive.List
                  data-slot="tests-tabs-list"
                  className="flex w-full flex-col items-stretch overflow-y-auto pe-1 text-foreground"
                >
                  {visibleGroups.map(group => (
                    <React.Fragment key={group.title}>
                      <div className="px-3 pt-3 pb-1 text-xs font-semibold tracking-wide text-foreground-secondary uppercase">
                        {group.title}
                      </div>
                      {group.entries.map(entry => (
                        <TabsPrimitive.Trigger
                          key={entry.key}
                          value={entry.key}
                          className="cursor-pointer rounded-sm px-3 py-1 text-start text-sm whitespace-nowrap outline-none hover:bg-item-hover focus-visible:outline-2 focus-visible:outline-primary-border data-active:bg-primary-background data-active:text-primary"
                        >
                          {entry.title}
                        </TabsPrimitive.Trigger>
                      ))}
                    </React.Fragment>
                  ))}
                  {visibleGroups.length ? null : <div className="px-3 py-2 text-foreground-secondary">No match</div>}
                </TabsPrimitive.List>
              </nav>
              {ALL_ENTRIES.map(({ key, Component }) => (
                <TabsPrimitive.Content key={key} value={key} className="min-w-0 flex-1 text-base outline-none">
                  <Component />
                </TabsPrimitive.Content>
              ))}
            </TabsPrimitive.Root>
          </div>
        </TooltipProvider>
      </PageTemplate>
    </RoomMediaContextProvider>
  );
}

export default Tests;
