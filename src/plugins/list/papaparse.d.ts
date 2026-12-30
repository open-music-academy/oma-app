// papaparse ships no types: the part of its API the plugin uses
declare module 'papaparse' {
  type ParseConfig<Row> = {
    encoding?: string;
    skipEmptyLines?: boolean;
    complete: (result: { data: Row[] }) => void;
    error?: (error: Error) => void;
  };

  const Papa: {
    parse<Row>(file: File, config: ParseConfig<Row>): void;
    unparse(rows: string[][], config?: { delimiter?: string }): string;
  };

  export default Papa;
}
