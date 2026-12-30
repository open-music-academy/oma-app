import type { ServerResponse } from 'node:http';
import type { Router } from 'express';
import compression from 'compression';
import { appPaths } from '../utils/app-paths.ts';
import expressStaticGzip from 'express-static-gzip';

// The build output, then the static files (favicons, fonts, images). A build file has a hash of its content in its name,
// so a changed file gets a new name and browsers can keep the old one for a year without asking again. A file without
// a hash must not get this header: browsers would not notice when it changes.
const HASHED_FILE_NAME = /-[A-Z0-9]{8}\.(js|css|json)(\.map)?(\.(br|gz))?$/;
const publicFolders = [
  {
    publicPath: '/',
    destination: appPaths.clientDir,
    setHeaders: (res: ServerResponse, filePath: string) => {
      if (HASHED_FILE_NAME.test(filePath)) {
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      }
    }
  },
  {
    publicPath: '/',
    destination: appPaths.staticDir,
    setHeaders: undefined
  }
];

class StaticController {
  registerMiddleware(router: Router) {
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

  registerAfterMiddleware(router: Router) {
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
