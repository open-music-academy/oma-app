# Charts: notes for developers

What the code does not show by itself. The plugin contract is in [docs/plugins.md](../../../docs/plugins.md).

## One plugin, two modes

`content.mode` is `chart` or `voting`, each with its own schema in `charts-info.tsx`. They are one plugin because both end in a chart.

## Chart mode

- The uploaded file (xlsx, xls, ods, csv, txt) is parsed in the browser and never stored: the content holds only the parsed numbers, so there are no CDN resources.
- Layout of the table: if the top left cell is empty, the first row holds the names of the data sets and the first column the labels. If it is filled, the first row holds the labels and every further row is a data set.
- Text files: a line `@@Label` starts a group, the lines below it are its values.
- `parseChartWorkbook` returns translation keys: an `error` rejects the file, `warnings` (text or empty cells, counted as 0) accept it.
- Pie, doughnut and polar area charts have one color for each label, all others one for each data set.

## Voting mode

Voting has no API or collection of its own. It uses document inputs (`allowsInput`), as `select-field` does, so it works only in documents of a room, and only room members can vote.

1. **Voting:** the display calls `onInputChanged({ [votingId]: { [questionKey]: optionKey or optionKeys } })`. The vote counts when the reader submits the document's input.
2. **Counting:** the editor loads all inputs of the document and counts the votes when the author closes the voting (`handleLockVoting`). Of several submissions of one user only the latest counts: `collectLatestVotes` relies on the API returning the newest first.
3. **Result:** `isLocked: true` and the counts go into the content (`results`). Readers see the chart after the author has saved the document; there are no live results.

Why it is built like this:

- **`votingId` instead of the section key:** a plugin's editor does not know the key of its section. The votes are stored under the voting's own ID, and the editor looks for it in all sections of all inputs. A new file with questions and a duplicated section get a new `votingId`, so old votes are not counted.
- **The document's ID comes from the URL** (`/docs/:documentId`), because the editor does not get it either.
- **The browser's storage:** `localStorage` keeps votes that are not submitted yet over a reload; a flag in `sessionStorage` prevents voting again in the same tab after submitting, when the page allows new input.
- **`isRoomPage()`** reads `window`, so the server renders another output than the browser: the known hydration error of this plugin, which the e2e tests accept (`CHARTS_HYDRATION_ERRORS`).

## Content of older versions

Properties that were added later (`title`, `width`, `behavior`, `colorPalette`, `axisMin`, `axisMax`) are optional in the schemas, because stored contents lack them. The components supply the defaults.
