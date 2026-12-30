import compression from 'compression';
import { appPaths } from '../utils/app-paths.js';
import expressStaticGzip from 'express-static-gzip';

// The build output, then the static files (favicons, fonts, images). A build file has a hash of its content in its name,
// so a changed file gets a new name and browsers can keep the old one for a year without asking again. A file without
// a hash must not get this header: browsers would not notice when it changes.
const HASHED_FILE_NAME = /-[A-Z0-9]{8}\.(js|css|json)(\.map)?(\.(br|gz))?$/;
const publicFolders = [
  {
    publicPath: '/',
    destination: appPaths.clientDir,
    setHeaders: (res, filePath) => {
      if (HASHED_FILE_NAME.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    }
  },
  {
    publicPath: '/',
    destination: appPaths.staticDir,
    setHeaders: null
  }
];

class StaticController {
  registerMiddleware(router) {
    publicFolders.forEach(({ publicPath, destination, setHeaders }) => {
      router.use(
        publicPath,
        expressStaticGzip(destination, {
          index: false,
          enableBrotli: true,
          orderPreference: ['br', 'gz'],
          serveStatic: {
            fallthrough: true,
            setHeaders
          }
        })
      );
    });
  }

  registerAfterMiddleware(router) {
    router.use(
      compression({
        level: 6,
        threshold: 1024,
        filter: (req, res) => (res.getHeader('Content-Encoding') ? false : compression.filter(req, res))
      })
    );
  }
}

export default StaticController;
