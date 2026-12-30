import type { NextFunction, Request, Response, Router } from 'express';
import createError from 'http-errors';
import routes from '../utils/routes.ts';
import Logger from '../common/logger.ts';
import PageRenderer from './page-renderer.tsx';
import { PAGE_NAME } from '../domain/page-name.ts';
import requestUtils from '../utils/request-utils.ts';
import ServerConfig from '../bootstrap/server-config.ts';
import { ERROR_CODES, HTTP_STATUS } from '../domain/constants.ts';
import { ValidationError } from '../domain/validation.ts';

const logger = new Logger(import.meta.url);

const IGNORED_NOT_FOUND_PATH_PATTERN = /(^\/\.well-known\/appspecific\/)|(^\/favicon\.ico)/;

// The errors that reach the error handler: those of http-errors, of the validation and all others
type AppError = Error & {
  status?: number;
  code?: string;
  error?: unknown;
  expose?: boolean;
  request?: ReturnType<typeof requestUtils.expressReqToRequest>;
  [key: string]: unknown;
};

class ErrorController {
  static dependencies = [ServerConfig, PageRenderer];

  pageRenderer: PageRenderer;
  serverConfig: ServerConfig;

  constructor(serverConfig: ServerConfig, pageRenderer: PageRenderer) {
    this.pageRenderer = pageRenderer;
    this.serverConfig = serverConfig;
  }

  registerErrorHandler(router: Router) {
    router.use((_req, _res, next) => next(createError(HTTP_STATUS.notFound)));

    router.use((err: AppError, req: Request, res: Response, _next: NextFunction) => {
      const isApiCall = this.acceptsJson(req);
      const consolidatedErr = this.consolidateError(err, req);

      if (isApiCall && this.tryRespondToApiError(req, res, consolidatedErr)) {
        return;
      }

      if (!isApiCall && this.tryRespondToPageError(req, res, consolidatedErr)) {
        return;
      }

      if (this.shouldLog(consolidatedErr)) {
        logger.fatal(consolidatedErr);
      }

      if (isApiCall) {
        this.sendErrorJson(res, consolidatedErr);
      } else {
        this.sendErrorPage(req, res, consolidatedErr);
      }
    });
  }

  transformToErrorObject(err: AppError) {
    if (err.error instanceof ValidationError) {
      const message = `${err.error.name}: ${err.error.message}`;
      const props = { ...err, details: err.error.details };
      delete props.error;
      return createError(HTTP_STATUS.badRequest, message, props);
    }

    return createError(HTTP_STATUS.internalServerError, err);
  }

  consolidateError(err: AppError, req: Request) {
    const consolidatedErr = err.status ? err : this.transformToErrorObject(err);
    consolidatedErr.expose = this.serverConfig.exposeErrorDetails;
    consolidatedErr.request = requestUtils.expressReqToRequest(req);
    return consolidatedErr;
  }

  acceptsJson(req: Request) {
    return req.accepts(['html', 'json']) === 'json';
  }

  shouldLog(error: AppError) {
    if (
      error.status === HTTP_STATUS.notFound
      && error.request
      && error.request.path
      && IGNORED_NOT_FOUND_PATH_PATTERN.test(error.request.path)
    ) {
      return false;
    }

    return true;
  }

  tryRespondToApiError(req: Request, res: Response, err: AppError) {
    if (err.code === ERROR_CODES.userAccountLocked) {
      res.status(HTTP_STATUS.unauthorized).json(err);
      return true;
    }

    if (
      err.status === HTTP_STATUS.unauthorized
      && !req.isAuthenticated()
      && req.cookies[this.serverConfig.sessionCookieName]
    ) {
      err.code = ERROR_CODES.sessionExpired;
      res.status(HTTP_STATUS.unauthorized).json(err);
      return true;
    }

    return false;
  }

  tryRespondToPageError(req: Request, res: Response, err: AppError) {
    if (
      err.status === HTTP_STATUS.unauthorized
      && err.code !== ERROR_CODES.userAccountLocked
      && !req.isAuthenticated()
    ) {
      const url = routes.getLoginUrl({ currentUrl: req.originalUrl });
      res.redirect(url);
      return true;
    }

    return false;
  }

  sendErrorJson(res: Response, err: AppError) {
    res.status(err.status!).type('json').send(this.errorToPlainObj(err));
  }

  sendErrorPage(req: Request, res: Response, error: AppError) {
    const initialState = { error: this.errorToPlainObj(error) };

    this.pageRenderer.sendPage(req, res, PAGE_NAME.error, initialState);
  }

  errorToPlainObj(err: AppError) {
    let keysToExpose = ['name', 'status', 'message', 'code'];
    if (err.expose) {
      keysToExpose = [...keysToExpose, 'stack', ...Object.keys(err)];
    }

    return keysToExpose
      .filter(key => !['expose', 'statusCode'].includes(key) && key in err && typeof err[key] !== 'function')
      .reduce<Record<string, unknown>>((obj, key) => {
        obj[key] = err[key];
        return obj;
      }, {});
  }
}

export default ErrorController;
