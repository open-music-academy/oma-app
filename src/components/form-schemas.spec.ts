import { describe, expect, it } from 'vitest';
import { displayName, emailAddress, requiredText, requiredValue, userPassword } from './form-schemas.ts';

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

    it('reports both rules for white space, as antd did', () => {
      expect(messages(schema, '  ')).toEqual(['required', 'invalid']);
    });

    it('rejects an address in use, ignoring case', () => {
      const inUseSchema = emailAddress({
        requiredMessage: 'required',
        invalidMessage: 'invalid',
        emailsInUse: ['someone@example.com'],
        inUseMessage: 'in use'
      });
      expect(messages(inUseSchema, 'Someone@Example.com')).toEqual(['in use']);
      expect(messages(inUseSchema, 'other@example.com')).toEqual([]);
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

  describe('displayName', () => {
    const schema = displayName({ requiredMessage: 'required', tooShortMessage: 'too short', minLength: 3 });

    it('requires a name of the minimum length without surrounding white space', () => {
      expect(messages(schema, '')).toEqual(['required']);
      expect(messages(schema, ' ab ')).toEqual(['too short']);
      expect(messages(schema, 'abc')).toEqual([]);
    });
  });

  describe('requiredValue', () => {
    it('rejects a missing value', () => {
      const schema = requiredValue('required');
      expect(messages(schema, undefined)).toEqual(['required']);
      expect(messages(schema, null)).toEqual(['required']);
      expect(messages(schema, '')).toEqual(['required']);
      expect(messages(schema, 0)).toEqual([]);
    });
  });
});
