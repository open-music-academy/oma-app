import { describe, expect, it } from 'vitest';
import { emailAddress, requiredText, userPassword } from './form-schemas.ts';

function messages(
  schema: { safeParse: (value: unknown) => { error?: { issues: { message: string }[] } } },
  value: unknown
) {
  return schema.safeParse(value).error?.issues.map(issue => issue.message) ?? [];
}

describe('form-schemas', () => {
  describe('requiredText', () => {
    const schema = requiredText('required');

    it('rejects an empty text and white space', () => {
      expect(messages(schema, '')).toEqual(['required']);
      expect(messages(schema, '  ')).toEqual(['required']);
    });

    it('accepts any other text', () => {
      expect(messages(schema, ' a ')).toEqual([]);
    });
  });

  describe('emailAddress', () => {
    const schema = emailAddress({ requiredMessage: 'required', invalidMessage: 'invalid' });

    it('reports only the missing value when it is empty', () => {
      expect(messages(schema, '')).toEqual(['required']);
    });

    it('reports an invalid address', () => {
      expect(messages(schema, 'not-an-email')).toEqual(['invalid']);
    });

    it('accepts a valid address', () => {
      expect(messages(schema, 'someone@example.com')).toEqual([]);
    });
  });

  describe('userPassword', () => {
    it('only requires a value without a message for invalid passwords', () => {
      const schema = userPassword({ requiredMessage: 'required' });
      expect(messages(schema, '')).toEqual(['required']);
      expect(messages(schema, 'a')).toEqual([]);
    });

    it('checks length and pattern with a message for invalid passwords', () => {
      const schema = userPassword({ requiredMessage: 'required', invalidMessage: 'invalid' });
      expect(messages(schema, '')).toEqual(['required']);
      expect(messages(schema, 'abc')).toEqual(['invalid']);
      expect(messages(schema, 'abcdefgh1')).toEqual([]);
    });
  });
});
