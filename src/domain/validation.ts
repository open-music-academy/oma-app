import type { ZodType } from 'zod';

type ValidationErrorDetail = {
  message: string;
  // Keys and indexes that lead to the invalid value, for example ['sections', 0, 'type']
  path: PropertyKey[];
};

export class ValidationError extends Error {
  details: ValidationErrorDetail[];

  constructor(details: ValidationErrorDetail[]) {
    const messages = details.map(({ path, message }) =>
      path.length ? `${path.map(String).join('.')}: ${message}` : message
    );
    super(messages.join('. '));
    Object.defineProperty(this, 'name', { value: 'ValidationError' });
    this.details = details;
  }
}

// Returns the result of the schema, which can differ from the data if the schema has defaults
export function parse<Output>(data: unknown, schema: ZodType<Output>): Output {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ValidationError(result.error.issues.map(({ message, path }) => ({ message, path })));
  }
  return result.data;
}

// Throws a ValidationError that names all problems if the data does not fit the schema
export function validate(data: unknown, schema: ZodType): void {
  parse(data, schema);
}
