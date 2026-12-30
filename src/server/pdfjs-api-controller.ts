import type { Router } from 'express';
import express from 'express';
import { resolvePathWithinPackage } from '../utils/module-utils.ts';

class PdfJsApiController {
  registerMiddleware(router: Router) {
    router.use('/api/v1/pdfjs-dist/build', express.static(resolvePathWithinPackage('pdfjs-dist', './legacy/build')));

    router.use('/api/v1/pdfjs-dist/cmaps', express.static(resolvePathWithinPackage('pdfjs-dist', './cmaps')));

    router.use('/api/v1/pdfjs-dist/wasm', express.static(resolvePathWithinPackage('pdfjs-dist', './wasm')));
  }
}

export default PdfJsApiController;
