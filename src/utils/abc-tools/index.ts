// biome-ignore lint/correctness/useImportExtensions: the rule does not know .d.cts files
import { vertaal } from '../../vendor/xml2abc.cjs';
import { transposeABC } from 'abc-notation-transposition';

/** The options are those of the converter, see src/vendor/xml2abc.cjs */
export function convertMusicXmlToAbc(
  xmlString: string,
  options?: Record<string, string | number>
): { result: string; warningMessage: string } {
  const xmlDocument = new window.DOMParser().parseFromString(xmlString, 'text/xml');
  const parserErrorElement = xmlDocument?.getElementsByTagName('parsererror')[0];
  if (parserErrorElement) {
    const errors = [...parserErrorElement.childNodes].map(el => el.textContent);
    throw new Error(`Parser errors:\n${errors.join('\n')}`);
  }

  const [result, errorMessage] = vertaal(xmlDocument, { p: '', b: 4, d: 4, ...options });
  if (!result) {
    throw new Error(errorMessage || 'Unknown error converting to ABC');
  }

  return { result, warningMessage: errorMessage || '' };
}

export function transposeAbc(abcCode: string, halfSteps: number, options?: Parameters<typeof transposeABC>[2]): string {
  return transposeABC(abcCode, halfSteps, options);
}
