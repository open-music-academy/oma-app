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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs.tsx';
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
            <Tabs
              orientation="vertical"
              value={activeKey}
              onValueChange={handleActiveKeyChange}
              className="flex-row items-start gap-8 phone:flex-col"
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
                <TabsList variant={null} className="w-full items-stretch overflow-y-auto pe-1">
                  {visibleGroups.map(group => (
                    <React.Fragment key={group.title}>
                      <div className="px-3 pt-3 pb-1 text-xs font-semibold tracking-wide text-foreground-secondary uppercase">
                        {group.title}
                      </div>
                      {group.entries.map(entry => (
                        <TabsTrigger
                          key={entry.key}
                          value={entry.key}
                          className="rounded-sm px-3 py-1 hover:bg-item-hover data-active:bg-primary-background data-active:text-primary"
                        >
                          {entry.title}
                        </TabsTrigger>
                      ))}
                    </React.Fragment>
                  ))}
                  {visibleGroups.length ? null : <div className="px-3 py-2 text-foreground-secondary">No match</div>}
                </TabsList>
              </nav>
              {ALL_ENTRIES.map(({ key, Component }) => (
                <TabsContent key={key} value={key} className="min-w-0 text-base">
                  <Component />
                </TabsContent>
              ))}
            </Tabs>
          </div>
        </TooltipProvider>
      </PageTemplate>
    </RoomMediaContextProvider>
  );
}

export default Tests;
