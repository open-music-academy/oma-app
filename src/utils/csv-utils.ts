import papaparse from 'papaparse';

export function objectsToCsv<T extends object>(objects: T[], headerKeys: readonly (keyof T & string)[]) {
  const encodeCsvValue = (value: unknown) => {
    return typeof value === 'number' ? value.toString() : `"${String(value).replace(/"/g, '""')}"`;
  };

  const toCsvRow = (values: readonly unknown[]) => values.map(encodeCsvValue).join(',');

  const headerRow = toCsvRow(headerKeys);
  const bodyRows = objects.map(obj => toCsvRow(headerKeys.map(key => obj[key])));

  return [headerRow, ...bodyRows, ''].join('\n');
}

export function csvToObjects(csvStringOrFile: string | File) {
  return new Promise<Record<string, string>[]>((resolve, reject) => {
    const rejectWithCsvError = (error: object) => reject(Object.assign(new Error(), error));

    papaparse.parse<Record<string, string>>(csvStringOrFile, {
      header: true,
      skipEmptyLines: true,
      error: error => rejectWithCsvError(error),
      complete: ({ data, errors }) => (errors.length ? rejectWithCsvError(errors[0]) : resolve(data))
    });
  });
}
