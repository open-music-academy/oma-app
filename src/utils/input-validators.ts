import {
  slugValidationPattern,
  passwordValidationPattern,
  minUserPasswordLength,
  documentTagValidationPattern,
  emailValidationPattern
} from '../domain/validation-constants.ts';

function isValidPassword(password: string | null | undefined) {
  const sanitizedPassword = (password || '').trim();
  return sanitizedPassword.length >= minUserPasswordLength && passwordValidationPattern.test(sanitizedPassword);
}

function isValidTag({ tag, allTags = [] }: { tag: string | null | undefined; allTags?: string[] }) {
  const trimmedTag = (tag || '').trim();

  if (!documentTagValidationPattern.test(trimmedTag)) {
    return false;
  }

  if (allTags.filter(t => t === trimmedTag).length > 1) {
    return false;
  }

  return true;
}

function isValidSlug(slug: string) {
  return slugValidationPattern.test(slug);
}

function isValidEmail(email: string) {
  return emailValidationPattern.test(email);
}

export default {
  isValidPassword,
  isValidTag,
  isValidSlug,
  isValidEmail
};
