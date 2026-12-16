import express from 'express';
import { resolvePathWithinPackage } from '../utils/module-utils.js';

class PdfJsApiController {
  registerMiddleware(router) {
    router.use('/api/v1/pdfjs-dist/build', express.static(resolvePathWithinPackage('pdfjs-dist', './legacy/build')));

    router.use('/api/v1/pdfjs-dist/cmaps', express.static(resolvePathWithinPackage('pdfjs-dist', './cmaps')));

    router.use('/api/v1/pdfjs-dist/wasm', express.static(resolvePathWithinPackage('pdfjs-dist', './wasm')));
  }
}

export default PdfJsApiController;
