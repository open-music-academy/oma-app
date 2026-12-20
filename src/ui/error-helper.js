import { toast } from 'sonner';
import { ERROR_CODES } from '../domain/constants.js';

// A notification as antd's: at the top right, with a title, a description and a close button; duration in seconds
function showNotification(showToast, title, description, duration) {
  showToast(title, { description, duration: duration * 1000, position: 'top-right', closeButton: true });
}

const tryToTranslateMessage = (error, t) => {
  if (error.status !== 400) {
    return null;
  }

  const isSlugInvalid = error.details?.find(detail => detail.path?.at(-1) === 'slug');
  return isSlugInvalid ? t('common:invalidSlug') : null;
};

export function handleApiError({ error, logger, t }) {
  const err = error.response?.body || error;

  if (err.code !== ERROR_CODES.operationCancelled) {
    showNotification(toast.error, err.name || t('common:error'), tryToTranslateMessage(err, t) || err.message, 10);
  }

  try {
    logger.error(err);
  } catch {
    // biome-ignore lint/suspicious/noConsole: carried over from an eslint-disable comment
    console.error(err);
  }
}

export function handleError({ message, error, logger, t, duration = 10 }) {
  const err = error.response?.body || error;

  if (err.code !== ERROR_CODES.operationCancelled) {
    showNotification(toast.error, t('common:error'), message || err.message, duration);
  }

  try {
    logger.error(err);
  } catch {
    // biome-ignore lint/suspicious/noConsole: carried over from an eslint-disable comment
    console.error(err);
  }
}

export function handleWarning({ message, logger, t, duration = 10 }) {
  showNotification(toast.warning, t('common:warning'), message, duration);

  try {
    logger.warn(message);
  } catch {
    // biome-ignore lint/suspicious/noConsole: carried over from an eslint-disable comment
    console.warn(message);
  }
}
