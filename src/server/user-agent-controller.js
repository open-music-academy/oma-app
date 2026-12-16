import Logger from '../common/logger.js';
import PageRenderer from './page-renderer.jsx';
import { PAGE_NAME } from '../domain/page-name.js';

const logger = new Logger(import.meta.url);

// The build targets this version, see dev-tools/esbuild.js and dev-tools/less.js
const MIN_SAFARI_VERSION = { major: 16, minor: 4 };

class UserAgentController {
  static dependencies = [PageRenderer];

  constructor(pageRenderer) {
    this.pageRenderer = pageRenderer;
  }

  isSpecificallyAllowedUserAgent(useragent) {
    return (useragent.source || '').includes('Microsoft Office');
  }

  isUnsuportedUserAgent(useragent) {
    if (useragent.isIE) {
      return true;
    }
    // Crawlers such as Applebot name an old Safari version although they run current code
    if (useragent.isSafari && !useragent.isBot) {
      const [major, minor = 0] = useragent.version.split('.').map(part => parseInt(part, 10));
      return (
        major < MIN_SAFARI_VERSION.major || (major === MIN_SAFARI_VERSION.major && minor < MIN_SAFARI_VERSION.minor)
      );
    }
    return false;
  }

  handleDetectBrowserSupport(req, res, next) {
    if (req.url.includes(PAGE_NAME.browserNotSupported)) {
      return next();
    }

    if (this.isSpecificallyAllowedUserAgent(req.useragent)) {
      return next();
    }

    if (this.isUnsuportedUserAgent(req.useragent)) {
      logger.warn(`Browser not supported. Redirecting due to useragent being: ${JSON.stringify(req.useragent)}`);
      // Temporary: browsers remember a permanent redirect and would still follow it after an update
      return res.redirect(302, `/${PAGE_NAME.browserNotSupported}`);
    }

    return next();
  }

  registerMiddleware(router) {
    router.use((req, res, next) => this.handleDetectBrowserSupport(req, res, next));
  }

  handleGetNotSupportedBrowserPage(req, res) {
    return this.pageRenderer.sendPage(req, res, PAGE_NAME.browserNotSupported);
  }

  registerPages(router) {
    router.get(`/${PAGE_NAME.browserNotSupported}`, (req, res) => this.handleGetNotSupportedBrowserPage(req, res));
  }
}

export default UserAgentController;
