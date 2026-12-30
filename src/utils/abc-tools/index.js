import { vertaal } from '../../vendor/xml2abc.cjs';
import { transposeABC } from 'abc-notation-transposition';

/**
 * @param {string} xmlString
 * @param {Record<string, string | number>} [options] the converter's options (see src/vendor/xml2abc.cjs)
 * @returns {{ result: string, warningMessage: string }}
 */
export function convertMusicXmlToAbc(xmlString, options) {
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

/**
 * @param {string} abcCode
 * @param {number} halfSteps
 * @param {object} [options]
 * @returns {string}
 */
export function transposeAbc(abcCode, halfSteps, options) {
  return transposeABC(abcCode, halfSteps, options);
}
