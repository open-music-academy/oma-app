import { toast } from 'sonner';
import type { TFunction } from 'i18next';
import type Logger from '../common/logger.ts';
import { ERROR_CODES } from '../domain/constants.ts';

// An error of an API call or any other error
type AppError = {
  name?: string;
  message?: string;
  status?: number;
  code?: string;
  details?: { path?: (string | number)[] }[];
  response?: { body?: AppError };
};

// A notification as antd's: at the top right, with a title, a description and a close button; duration in seconds
function showNotification(
  showToast: typeof toast.error,
  title: string,
  description: string | null | undefined,
  duration: number
) {
  showToast(title, { description, duration: duration * 1000, position: 'top-right', closeButton: true });
}

const tryToTranslateMessage = (error: AppError, t: TFunction) => {
  if (error.status !== 400) {
    return null;
  }

  const isSlugInvalid = error.details?.find(detail => detail.path?.at(-1) === 'slug');
  return isSlugInvalid ? t('common:invalidSlug') : null;
};

export function handleApiError({ error, logger, t }: { error: unknown; logger: Logger; t: TFunction }) {
  const err = (error as AppError).response?.body || (error as AppError);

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

export function handleError({
  message,
  error,
  logger,
  t,
  duration = 10
}: {
  message?: string | null;
  error: unknown;
  logger: Logger;
  t: TFunction;
  duration?: number;
}) {
  const err = (error as AppError).response?.body || (error as AppError);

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

export function handleWarning({
  message,
  logger,
  t,
  duration = 10
}: {
  message: string;
  logger: Logger;
  t: TFunction;
  duration?: number;
}) {
  showNotification(toast.warning, t('common:warning'), message, duration);

  try {
    logger.warn(message);
  } catch {
    // biome-ignore lint/suspicious/noConsole: carried over from an eslint-disable comment
    console.warn(message);
  }
}
