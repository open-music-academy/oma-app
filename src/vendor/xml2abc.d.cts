/** Converts a MusicXML document. Returns the ABC code and the messages of the converter. */
export declare function vertaal(
  xmlDocument: Document,
  options: Record<string, string | number>
): [result: string, errorMessage: string];
