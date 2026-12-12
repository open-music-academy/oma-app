import compression from 'compression';
import { fileURLToPath } from 'node:url';
import expressStaticGzip from 'express-static-gzip';

// Images, then the build output (hashed file names, cached for a week), then the other static files
const publicFolders = [
  {
    publicPath: '/images/',
    destination: fileURLToPath(new URL('../images', import.meta.url)),
    setHeaders: null
  },
  {
    publicPath: '/',
    destination: fileURLToPath(new URL('../../dist', import.meta.url)),
    setHeaders: res => {
      res.setHeader('Cache-Control', 'public, max-age=604800');
    }
  },
  {
    publicPath: '/',
    destination: fileURLToPath(new URL('../static', import.meta.url)),
    setHeaders: null
  }
];

class StaticController {
  registerMiddleware(router) {
    publicFolders.forEach(({ publicPath, destination, setHeaders }) => {
      router.use(publicPath, expressStaticGzip(destination, {
        index: false,
        enableBrotli: true,
        orderPreference: ['br', 'gz'],
        serveStatic: {
          fallthrough: true,
          setHeaders
        }
      }));
    });
  }

  registerAfterMiddleware(router) {
    router.use(compression({
      level: 6,
      threshold: 1024,
      filter: (req, res) => res.getHeader('Content-Encoding') ? false : compression.filter(req, res)
    }));
  }
}

export default StaticController;
