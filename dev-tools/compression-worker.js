import zlib from 'node:zlib';
import { parentPort } from 'node:worker_threads';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

// Compresses one file per message with gzip (level 9) and brotli (quality 11), as the sequential version did;
// a variant that is not smaller than the original is not written. Reports what it did.
parentPort.on('message', ({ filePath, minSize, override }) => {
  const content = readFileSync(filePath);
  const result = { filePath, originalSize: content.length, skipped: false, gzip: null, brotli: null };
  if (content.length < minSize) {
    result.skipped = true;
    parentPort.postMessage(result);
    return;
  }
  const variants = [
    ['gzip', `${filePath}.gz`, () => zlib.gzipSync(content, { level: 9 })],
    [
      'brotli',
      `${filePath}.br`,
      () => zlib.brotliCompressSync(content, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } })
    ]
  ];
  for (const [name, targetPath, compress] of variants) {
    if (!override && existsSync(targetPath)) {
      result[name] = 'exists';
    } else {
      const compressed = compress();
      if (compressed.length < content.length) {
        writeFileSync(targetPath, compressed);
        result[name] = compressed.length;
      }
    }
  }
  parentPort.postMessage(result);
});
