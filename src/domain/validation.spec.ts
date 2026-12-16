import * as z from 'zod';
import { describe, expect, it } from 'vitest';
import { parse, validate, ValidationError } from './validation.ts';

const schema = z.strictObject({
  title: z.string().min(1),
  items: z.array(z.strictObject({ key: z.string() })).default([])
});

function catchError(callback: () => unknown) {
  try {
    callback();
  } catch (error) {
    return error;
  }
  return null;
}

describe('validation', () => {
  it('accepts valid data', () => {
    expect(() => validate({ title: 'a' }, schema)).not.toThrow();
  });

  it('names all problems and where they are', () => {
    const error = catchError(() => validate({ items: [{ key: 'a' }, { key: 1 }], other: 1 }, schema));
    expect(error).toBeInstanceOf(ValidationError);
    expect(error).toMatchObject({
      name: 'ValidationError',
      details: [{ path: ['title'] }, { path: ['items', 1, 'key'] }, { path: [] }],
      message:
        'title: Invalid input: expected string, received undefined. '
        + 'items.1.key: Invalid input: expected string, received number. '
        + 'Unrecognized key: "other"'
    });
  });

  it('returns the data with defaults', () => {
    expect(parse({ title: 'a' }, schema)).toEqual({ title: 'a', items: [] });
  });
});
