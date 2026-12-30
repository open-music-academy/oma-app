# Styling

Tailwind CSS with shadcn/ui components, and a few plain CSS files. The build compiles `src/tailwind.css` into one file that every page links.

**A file that uses Tailwind classes must be named by an `@source` rule in `src/tailwind.css`,** otherwise its classes are missing from the result.

## Design values

Colors, font, radius and control heights are defined once, as `--oma-*` custom properties in `src/styles/theme.css`, with Tailwind theme names for colors and some spacings (`bg-primary`, `p-content`).

`cn` (which merges classes) knows only Tailwind's own names:

- It takes an unknown `text-<name>` for a color and drops the other color class. Font sizes therefore have no names: `text-(length:--oma-font-size-sm)`.
- Spacings in classes that `cn` merges are written with the variable: `p-(--oma-control-spacing)`.

## Styling a component

- **Classes sit where the element is rendered.** Don't add class names that only serve as hooks. The old names like `UsedStorage-progress` go when a component is worked on, unless plain CSS or a test needs them.
- **A state is a condition in the JSX** (`cn(…, isActive && '…')`), not a class set on the element.
- **Don't style a component from outside** (no `[&_[data-slot=…]]` classes) and avoid `!` classes. Where a caller needs another look, the component gets a prop or a variant (`Card variant="tile"`).
- **Repeated class strings** are in `src/components/utility-classes.ts`: `contentWidthClassName(width)` for a section's stored width, action buttons, page titles, dialogs and others.
- **Breakpoints:** `phone`, `not-phone`, `desktop`, `not-desktop`, `tablet`, `phone-portrait`, `phone-landscape`.
- **Hover:** `hovered:` is `:hover` also on touch devices (Tailwind's `hover:` is not); `can-hover:` applies only where the device can hover.

## shadcn/ui

The components are in `src/components/ui/` (style `radix-nova`, `components.json`). `pnpm ui:add <component…>` adds one with the pinned CLI; add the packages it names with pnpm. Existing components are adapted and are kept unless `--overwrite` is given.

A new component is adapted to the application's look, with a comment in the file that says what was changed. Components import each other relatively with the extension and merge classes with `cn`.

The page `/tests` (development only, for admins) shows the components in their states. A new component gets a sample in `src/components/pages/tests/samples/` and an entry in `src/components/pages/tests/entries.ts`.

## Icons

Tabler icons (`@tabler/icons-react`) and the application's own SVG icons in `src/components/icons/`. The Tabler icons in use are defined once in `src/components/icons/icons.tsx` under Tabler's names (`IconPlus`; 1em, stroke 2); add new ones there.

Icons are hidden from assistive technology unless they have an `aria-label`. The labels are in English and not translated:

- An icon beside text has no label.
- An icon-only control has the `aria-label` itself.
- An icon that stands alone (a status mark, a tooltip trigger, the only content of a clickable element that is not a button) gets a descriptive `aria-label`.

## Plain CSS

Plain CSS is only for the theme, the font, the element rules (`src/styles/`), rendered Markdown, other libraries' markup (plyr, abcjs), and the page shown to old browsers (`browser-not-supported.css`), which may not support cascade layers. A component's CSS file is next to it (`{name}.css`), under one class of the component, and is imported in `src/tailwind.css`.

Which rule wins:

- Tailwind's rules are all in cascade layers, so unlayered plain CSS wins wherever both apply. The element rules in `src/styles/elements.css` therefore leave out elements with `data-slot`.
- The link rules are in the layer `elements`, between the preflight and the classes, so a component's classes decide how its links look.
- Tailwind's preflight is not global: `src/styles/ui-base.css` applies it only inside shadcn/ui components (`data-slot`). It stops at the children of a part marked `data-slot-content` (a panel body, a dialog body, a card title), so the application's content there keeps the browser's defaults.
