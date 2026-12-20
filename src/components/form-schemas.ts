import * as z from 'zod';
import inputValidators from '../utils/input-validators.js';
import { emailValidationPattern } from '../domain/validation-constants.js';

/*
 * Zod schemas for the fields of the application's forms (Phase 5, step 10), replacing antd's rules. They take the
 * translated messages, so a form builds them while it renders. As with antd's rules, every rule is checked and each
 * failing one adds its message; the rules after "required" skip an empty value, as antd's did.
 */

// antd's `{ required: true, whitespace: true }`: a text that is not empty or only white space
export function requiredText(message: string) {
  return z.string().refine(value => value.trim() !== '', { message });
}

// An email address: required, then antd's email pattern (also used by the server, `emailSchema`); with `emailsInUse`
// (lower case), none of them
export function emailAddress({
  requiredMessage,
  invalidMessage,
  emailsInUse = [],
  inUseMessage = ''
}: {
  requiredMessage: string;
  invalidMessage: string;
  emailsInUse?: string[];
  inUseMessage?: string;
}) {
  return requiredText(requiredMessage)
    .refine(value => value === '' || emailValidationPattern.test(value), { message: invalidMessage })
    .refine(value => value === '' || !emailsInUse.includes(value.toLowerCase()), { message: inUseMessage });
}

// A user password: required, then (unless only required) the length and the pattern of new passwords
export function userPassword({
  requiredMessage,
  invalidMessage = null
}: {
  requiredMessage: string;
  invalidMessage?: string | null;
}) {
  const schema = requiredText(requiredMessage);
  return invalidMessage
    ? schema.refine(value => value === '' || inputValidators.isValidPassword(value), { message: invalidMessage })
    : schema;
}

// A display name: required, then at least `minLength` characters without the surrounding white space
export function displayName({
  requiredMessage,
  tooShortMessage,
  minLength
}: {
  requiredMessage: string;
  tooShortMessage: string;
  minLength: number;
}) {
  return requiredText(requiredMessage).refine(value => value === '' || value.trim().length >= minLength, {
    message: tooShortMessage
  });
}

// A text from a list: one of `values` (antd's `{ required: true }` on a select)
export function requiredValue(message: string) {
  return z.unknown().refine(value => value !== undefined && value !== null && value !== '', { message });
}
