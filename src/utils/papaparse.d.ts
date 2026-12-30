// papaparse ships no types: the part of its API the application uses
declare module 'papaparse' {
  type ParseConfig<Row> = {
    encoding?: string;
    // Rows as objects, with the first row as the keys
    header?: boolean;
    skipEmptyLines?: boolean;
    complete: (result: { data: Row[]; errors: Error[] }) => void;
    error?: (error: Error) => void;
  };

  const Papa: {
    parse<Row>(input: File | string, config: ParseConfig<Row>): void;
    unparse(rows: string[][], config?: { delimiter?: string }): string;
  };

  export default Papa;
}
