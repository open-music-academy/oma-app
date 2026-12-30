# Flipbook: notes for developers

What the code does not show by itself. The plugin contract is in [docs/plugins.md](../../../docs/plugins.md). Almost everything here concerns `flipbook-page-flip.tsx`, the wrapper around the library `page-flip` (not `react-pageflip`, which is outdated).

## The library and React

- `page-flip` moves the page elements it gets, so the pages are built as DOM elements in an effect, not with JSX.
- **Every start needs a new book element.** With a reused one, starting again after reordering pages fails without an error.
- `pagesKey` joins the content of all pages into one text; when it changes, the book is built anew. A new page property that affects the display must be added to it.
- The library sets `display: block` as inline style on the page elements. Don't use flex or grid on the page element itself, only on the content element inside.
- In pages with a floating image, the text's paragraphs are direct children of the layout element. A wrapper around them would keep the text from flowing around the image.

## Single page on small screens

Below `PORTRAIT_THRESHOLD` (600 px) the book shows one page. `usePortrait: true` is not enough: the library changes only when the container is narrower than twice `minWidth`, so `minWidth` is set to just over half the container's width.

## Scaling

The content is laid out for a page 500 px wide (`CONTENT_SCALE_REF`) and scaled down with `zoom` through the CSS variable `--flipbook-content-scale`, never up. The height is divided by the same factor, so that the content still fills the page. The preview in the editor (`isEditorPreview`) always shows two pages, has a fixed scale and no controls.

## Audio

- `audioTimecodes` holds the second at which the book turns to each page (`null`: none). When two pages are visible, every other time code is enough.
- `onProgress` counts from the start of the playback range, in milliseconds, and fires about every 20 ms. `currentPageRef` is therefore set at once when a page turns, not only after rendering; otherwise the same turn would start again and again.
- `isPlayingRef` mirrors the state, so that the progress callback stays the same while playing.
- While the audio plays and turns pages, an invisible layer and disabled buttons block turning by hand.

## Printing

- The copies for printing are made after abcjs has rendered the notation and before the library starts, because the library then transforms the pages.
- `isPrinting` is set with `flushSync`, because `window.print()` blocks. With several flipbooks on a page, only the one whose button was clicked is printed.
- The margin is a padding of the printed page, and `@page` has none: this keeps the browser from printing its header and footer (URL, date).
- The printed copies need `zoom: 1`, no fixed height and no padding of their own (the cover's large top padding is meant for small pages).

## Content of older versions

The schemas accept unknown keys (`z.looseObject`), and optional page properties also accept `null`: stored contents have both.
