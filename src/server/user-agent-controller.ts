import type { NextFunction, Request, Response, Router } from 'express';
import type { Details } from 'express-useragent';
import Logger from '../common/logger.ts';
import PageRenderer from './page-renderer.tsx';
import { PAGE_NAME } from '../domain/page-name.ts';

const logger = new Logger(import.meta.url);

// The build targets this version, see dev-tools/esbuild.ts
const MIN_SAFARI_VERSION = { major: 16, minor: 4 };

class UserAgentController {
  static dependencies = [PageRenderer];

  pageRenderer: PageRenderer;

  constructor(pageRenderer: PageRenderer) {
    this.pageRenderer = pageRenderer;
  }

  isSpecificallyAllowedUserAgent(useragent: Details) {
    return (useragent.source || '').includes('Microsoft Office');
  }

  isUnsuportedUserAgent(useragent: Details) {
    if (useragent.isIE) {
      return true;
    }
    // Crawlers such as Applebot name an old Safari version although they run current code
    if (useragent.isSafari && !useragent.isBot) {
      const [major, minor = 0] = useragent.version.split('.').map((part: string) => parseInt(part, 10));
      return (
        major < MIN_SAFARI_VERSION.major || (major === MIN_SAFARI_VERSION.major && minor < MIN_SAFARI_VERSION.minor)
      );
    }
    return false;
  }

  handleDetectBrowserSupport(req: Request, res: Response, next: NextFunction) {
    if (req.url.includes(PAGE_NAME.browserNotSupported)) {
      return next();
    }

    if (this.isSpecificallyAllowedUserAgent(req.useragent!)) {
      return next();
    }

    if (this.isUnsuportedUserAgent(req.useragent!)) {
      logger.warn(`Browser not supported. Redirecting due to useragent being: ${JSON.stringify(req.useragent)}`);
      // Temporary: browsers remember a permanent redirect and would still follow it after an update
      return res.redirect(302, `/${PAGE_NAME.browserNotSupported}`);
    }

    return next();
  }

  registerMiddleware(router: Router) {
    router.use((req, res, next) => this.handleDetectBrowserSupport(req, res, next));
  }

  handleGetNotSupportedBrowserPage(req: Request, res: Response) {
    return this.pageRenderer.sendPage(req, res, PAGE_NAME.browserNotSupported);
  }

  registerPages(router: Router) {
    router.get(`/${PAGE_NAME.browserNotSupported}`, (req, res) => this.handleGetNotSupportedBrowserPage(req, res));
  }
}

export default UserAgentController;
