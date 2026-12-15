import compression from 'compression';
import { appPaths } from '../utils/app-paths.js';
import expressStaticGzip from 'express-static-gzip';

// The build output (hashed file names, cached for a week), then the static files (favicons, fonts, images)
const publicFolders = [
  {
    publicPath: '/',
    destination: appPaths.clientDir,
    setHeaders: res => {
      res.setHeader('Cache-Control', 'public, max-age=604800');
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
