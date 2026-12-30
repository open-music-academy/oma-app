# abc-tools

Converts MusicXML to ABC notation and transposes ABC notation. Used by `src/components/abc-input.tsx`.

~~~js
import { convertMusicXmlToAbc, transposeAbc } from '../utils/abc-tools/index.ts';

// converts MusicXML to ABC code (with denominator 4)
const result1 = convertMusicXmlToAbc(xmlString, { d: 4 });

// transposes ABC code 2 half steps down
const result2 = transposeAbc(abcCode, -2);
~~~

The conversion is done by `xml2abc.cjs` by Wim Vree, third-party code under the LGPL, which is in [src/vendor/](../../vendor/README.md), together with `fake-jquery.cjs`, the small part of the jQuery API that it uses.

Formerly the npm package `@educandu/abc-tools` (repository `educandu/abc-tools`, version 3.0.0), imported into `oma-app` with its history in Phase 2d (D-038). License: MIT, see the [LICENSE](../../../LICENSE) in the repository root.
