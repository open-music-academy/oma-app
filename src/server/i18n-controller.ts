import type { NextFunction, Request, Response, Router } from 'express';
import iso3166 from '@unly/iso3166-1';
import Logger from '../common/logger.ts';
import acceptLanguageParser from 'accept-language-parser';
import { UI_LANGUAGE_COOKIE_NAME } from '../domain/constants.ts';
import { getLongLastingExpirationDateFromNow } from '../common/cookie.ts';
import { SUPPORTED_UI_LANGUAGES, DEFAULT_UI_LANGUAGE, type UiLanguage } from '../resources/ui-language.ts';

const logger = new Logger(import.meta.url);

class I18nController {
  handleDetectUiLanguage(req: Request, res: Response, next: NextFunction) {
    const uiLanguage = this._detectLanguageFromRequest(req);
    req.uiLanguage = uiLanguage;
    res.cookie(UI_LANGUAGE_COOKIE_NAME, uiLanguage, {
      expires: getLongLastingExpirationDateFromNow(),
      sameSite: 'lax'
    });
    next();
  }

  _detectLanguageFromRequest(req: Request) {
    return this._detectLanguageFromCookie(req) || this._detectLanguageFromAcceptHeader(req) || DEFAULT_UI_LANGUAGE;
  }

  _detectLanguageFromCookie(req: Request) {
    const langFromCookie = (req.cookies || {})[UI_LANGUAGE_COOKIE_NAME];
    return SUPPORTED_UI_LANGUAGES.includes(langFromCookie) ? langFromCookie : null;
  }

  _detectLanguageFromAcceptHeader(req: Request) {
    const acceptLanguageHeader = req.get('accept-language');
    if (!acceptLanguageHeader) {
      return null;
    }

    let foundLanguage: UiLanguage | null;
    try {
      // Resolves the best language to use, based on an array of supportedLanguages
      // acceptLanguageParser.pick returns either a language ('fr') or a locale ('fr-FR')
      const bestSupportedLanguage = acceptLanguageParser.pick(SUPPORTED_UI_LANGUAGES, acceptLanguageHeader, {
        loose: true
      });

      if (bestSupportedLanguage) {
        // Attempts to convert the language/locale into an actual language (2 chars string)
        foundLanguage = iso3166.to2(iso3166.fromLocale(bestSupportedLanguage)).toLowerCase() as UiLanguage;
      } else {
        foundLanguage = null;
      }
    } catch (error) {
      // @ts-expect-error The logger is no function, so an error here reaches the error page
      logger(error);
      foundLanguage = null;
    }

    return foundLanguage;
  }

  registerMiddleware(router: Router) {
    router.use((req, res, next) => this.handleDetectUiLanguage(req, res, next));
  }
}

export default I18nController;
