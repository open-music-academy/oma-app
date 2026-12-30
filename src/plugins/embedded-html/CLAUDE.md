# Embedded HTML: notes for developers

What the code does not show by itself. The plugin contract is in [docs/plugins.md](../../../docs/plugins.md).

## Isolation

The display builds one HTML document from the three texts `html`, `css` and `js` and shows it with `srcdoc` in an iframe with `sandbox`. **Never add `allow-same-origin`:** without it, the author's scripts have no access to the page, the session or the API. Every author may use the plugin, and nobody reviews the scripts, so the sandbox is the only protection.

## Height and zoom

The page cannot look into the iframe. A script added to the document (`RESIZE_SCRIPT`) reports the height with `postMessage`, and scales content down that is wider than the frame. The display also asks for the height, because an iframe rendered by the server may have loaded before React runs. `content.height` counts until the first report.

## Uploads

- Files are read in the browser and stored as text in the content, not in the CDN. From an HTML file, the content of `<style>` and inline `<script>` elements moves to `css` and `js`, and only the content of `<body>` is kept.
- References to local CSS and JavaScript files are removed: the author uploads those files separately. Local images are not replaced: images need a full URL, because the display does not resolve `cdn://` URLs.
- `cssOriginal` holds the CSS from before the automatic scrollbar correction, so that it can be undone. `null` means that there is nothing to undo.
- The editor warns above 1 MB: the texts are part of the document and of every revision of it.
