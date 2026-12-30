# Third-party code

Code written by others under licenses other than the MIT license of this repository. Each file keeps its license header; changes are marked in the code. This is the only folder of `src/` in which JavaScript stays (without counting the tests, which are still being converted).

| File | Author and source | License | Used by |
| --- | --- | --- | --- |
| `xml2abc.cjs` | Willem Vree, xml2abc-js revision 118 ([source](https://wim.vree.org/js/xml2abc-js_index.html)) | [GNU Lesser General Public License](http://www.gnu.org/licenses/lgpl.html) | `src/utils/abc-tools/` (MusicXML to ABC conversion) |

`xml2abc.cjs` came with the npm package `@educandu/abc-tools` (Phase 2d, D-038). The educandu team added the `require` of `fake-jquery.cjs`; its path changed when the files moved here.

`fake-jquery.cjs` is not third-party code: the educandu team wrote it, and it is under the MIT license of this repository. It provides the small part of the jQuery API that `xml2abc.cjs` uses. It is here, in CommonJS, because only `xml2abc.cjs` loads it, with `require`.
