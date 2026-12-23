# Music mapping

Interactive mapping exercises that connect questions with answers.

- Card types: text, image, audio, video and ABC notation
- Draw connection arrows between question and answer cards; remove an arrow by clicking on it
- Check mode: correct connections turn green, incorrect ones red
- Reset all connections and start over
- Randomized display order of the elements
- ABC notation with optional MIDI playback
- Drag-and-drop reordering of the elements in the editor
- Copyright notices with Markdown for media elements

The CSS classes still carry the `Example` name of the plugin template it was created from.

## Names

Documents store the type name: never change it. The translation namespace is the type name. The CSS classes are internal (no content uses them: Markdown is rendered without HTML, embedded HTML runs in its own frame) and are being replaced by Tailwind classes (D-078).

- Type name and translation namespace: `benewagner/educandu-plugin-music-mapping`
- CSS classes: `EP_Educandu_Example_*`
- Translations: `music-mapping.yml`

## Origin

Formerly the separate repository `educandu-plugin-music-mapping` (version 1.0.7), imported into `oma-app` with its history in Phase 2. It is no npm package any more: it is registered in `src/plugins/plugin-registry.js` and enabled in `src/bootstrap/app-config.js`, and its styles and translations are picked up by the build.

The plugin contract is described in [docs/analysis/plugins.md](../../../docs/analysis/plugins.md). License: MIT, see the [LICENSE](../../../LICENSE) in the repository root.
