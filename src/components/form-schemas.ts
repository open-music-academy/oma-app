import * as z from 'zod';
import inputValidators from '../utils/input-validators.js';
import { emailValidationPattern } from '../domain/validation-constants.js';

/*
 * Zod schemas for the fields of the application's forms (Phase 5, step 10), replacing antd's rules. They take the
 * translated messages, so a form builds them while it renders. Each check stops at the first failing rule, so a
 * field shows one message at a time, as antd did for these rules.
 */

// antd's `{ required: true, whitespace: true }`: a text that is not empty or only white space
export function requiredText(message: string) {
  return z.string().refine(value => value.trim() !== '', { message, abort: true });
}

// An email address: required, then antd's email pattern (also used by the server, `emailSchema`)
export function emailAddress({ requiredMessage, invalidMessage }: { requiredMessage: string; invalidMessage: string }) {
  return requiredText(requiredMessage).refine(value => emailValidationPattern.test(value), {
    message: invalidMessage,
    abort: true
  });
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
    ? schema.refine(value => inputValidators.isValidPassword(value), { message: invalidMessage, abort: true })
    : schema;
}
