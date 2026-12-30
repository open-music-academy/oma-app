# Plugin-System – Analyse

Stand: 2026-12-21
Commit: HEAD

## Registrierung

- Zentrale Stelle: [src/plugins/plugin-registry.js](../../src/plugins/plugin-registry.js).
- Registriert werden 29 eingebaute Plugins und die 11 OMA-Plugins (Phase 2 importiert, seit Phase 2b in derselben Liste `builtInPluginInfos`). Welche davon aktiv sind und in welcher Reihenfolge sie angeboten werden, legt die Liste `plugins` in [src/bootstrap/app-config.js](../../src/bootstrap/app-config.js) fest; `OMA_DISABLED_PLUGINS` nimmt einzelne heraus. `annotation` ist eingebaut, aber nicht aktiv.
- Plugin-Info-Klassen werden über den DI-Container instanziiert und können daher selbst Dependencies haben (z. B. `MarkdownInfo` → `GithubFlavoredMarkdown`).

## Contract (Plugin-Info-Klasse)

Pro Plugin existiert eine `*-info.tsx`. Referenz: [src/plugins/image/image-info.tsx](../../src/plugins/image/image-info.tsx); die Typen stehen in [src/plugins/plugin-types.ts](../../src/plugins/plugin-types.ts).

**Statisch:**

- `typeName` – eindeutige ID, wird in gespeicherten Dokumenten referenziert. **Niemals ändern** ohne Migration.
- `dependencies` – DI-Liste.

**Methoden:**

| Methode | Zweck |
|---|---|
| `getDisplayName(t)` | Anzeigename (i18n) |
| `getIcon()` | React-Icon-Komponente |
| `resolveDisplayComponent()` | async, liefert Display-Komponente (lazy `import()`) |
| `resolveEditorComponent()` | async, liefert Editor-Komponente (lazy `import()`) |
| `getDefaultContent(t)` | Initial-Content für neue Sections |
| `validateContent(content)` | Zod-Validierung des persistierten Contents (`validate` aus `src/domain/validation.ts`) |
| `cloneContent(content)` | Deep-Clone für Duplizieren |
| `redactContent(content, targetRoomId)` | Filtert URLs nach Raum-Zugriff |
| `getCdnResources(content)` | Liefert S3-URLs für GC / Media-Tracking |
| `getTextRepresentation(content)` | Für Suche/Index |

## Begleit-Dateien pro Plugin

Im Plugin-Ordner (`src/plugins/<name>/`):

- `<name>-info.tsx` – Contract (s. o.).
- `<name>-display.tsx` – Display-Komponente.
- `<name>-editor.tsx` – Editor-Komponente.
- `<name>-icon.tsx` – Icon.
- `<name>.css` – reines CSS, optional, nur für gerendertes Markdown und das Markup fremder Bibliotheken (alles andere sind Tailwind-Klassen im JSX); muss in `src/tailwind.css` importiert werden (`@import`), ebenso brauchen Dateien mit Tailwind-Klassen dort eine `@source`-Zeile.
- `<name>.yml` – Übersetzungen, optional, wird in `dist/resources.json` gemerged.

## Caching / Preload

[src/plugins/registered-plugin.js](../../src/plugins/registered-plugin.js) wrappt jede Info-Instanz und cached geladene Display-/Editor-Komponenten in `ensureDisplayComponentIsLoaded()` / `ensureEditorComponentIsLoaded()`. Bootstrap ruft `pluginRegistry.ensureAllComponentsAreLoaded()`, sodass zur Request-Zeit nichts mehr dynamisch importiert wird.

## Neues Plugin hinzufügen

Info-Klasse in `builtInPluginInfos` in [src/plugins/plugin-registry.js](../../src/plugins/plugin-registry.js) eintragen und den `typeName` in die Liste `plugins` in [src/bootstrap/app-config.js](../../src/bootstrap/app-config.js) aufnehmen. Übersetzungen (`*.yml`) im Plugin-Ordner sammelt der Übersetzungs-Build (`buildTranslations` in `dev-tools/tasks.js`) automatisch ein; CSS-Dateien und Dateien mit Tailwind-Klassen werden in `src/tailwind.css` eingetragen.

Die früheren `customResolvers` (Custom-Plugins, Page-Template, Homepage-Template, Site-Logo) gibt es seit Phase 2b nicht mehr (D-036): Seit Phase 2c importieren die Seiten in `src/components/pages/` `PageTemplate`, `HomepageTemplate` und `SiteLogo` aus `src/components/` direkt; [src/domain/page-resolver.js](../../src/domain/page-resolver.js) liefert nur noch die Seitenkomponente.

## Eingebaute Plugins (Stand Commit b1a1d031)

Audio, Video, Image, Table, Iframe, Catalog, Markdown, PdfViewer, TextField, Separator, Whiteboard, Annotation, DiagramNet, QuickTester, AbcNotation, EarTraining, SelectField, AudioWaveform, MediaAnalysis, MatchingCards, MediaSlideshow, MusicXmlViewer, TableOfContents, FileUploadField, MultitrackMedia, InteractiveMedia, MusicAccentuation, MarkdownWithImage, CombinedMultitrackMedia.

OMA-Plugins (Typnamen mit Präfix, z. B. `musikisum/educandu-plugin-charts`, in Dokumenten gespeichert und daher unveränderlich): Piano, List, MusicMapping, ProgressionModels, GapGenius, OrchestrationAssistant, PitchAnalyzer, EmbeddedHtml, Flipbook, Charts, MeiStudio.

## Hinweise für neue Plugins

- **Kein offizielles Sample-Plugin** im Repo – beim Schreiben eines neuen Plugins am ehesten `markdown` oder `image` als Vorlage nehmen.
- Der `validateContent()`-Check läuft auch beim Laden aus der DB – ein inkompatibles Schema-Update muss mit Migration der bestehenden Dokumente einhergehen.
- `getCdnResources()` ist wichtig für die Media-Library-Pflege (sonst werden referenzierte Dateien als verwaist behandelt und ggf. gelöscht).
