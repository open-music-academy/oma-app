import os from 'node:os';
import { glob } from 'glob';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import type { CompressionJob, CompressionResult } from './compression-worker.ts';

// Pre-compresses files for express-static-gzip (brotli quality 11 and gzip level 9), in one worker thread per
// CPU core. Source maps are left out: only developer tools load them, and they took most of the time.
export async function compressFiles({
  sourceDir,
  minSize = 1024,
  patterns = '**/*.{js,css,html,svg,json,xml,txt}',
  override = false
}: {
  sourceDir: string | string[];
  minSize?: number;
  patterns?: string;
  override?: boolean;
}) {
  const directories = Array.isArray(sourceDir) ? sourceDir : [sourceDir];
  const files: string[] = [];
  for (const directory of directories) {
    const results = await glob(`${directory}/${patterns}`, { nodir: true });
    files.push(...results.map(result => path.resolve(result)));
  }

  const workerCount = Math.max(1, Math.min(os.availableParallelism(), files.length));
  console.log(`\nCompressing ${files.length} files with ${workerCount} worker threads`);

  const stats = {
    processed: 0,
    skipped: 0,
    gzipCreated: 0,
    gzipSkipped: 0,
    brotliCreated: 0,
    brotliSkipped: 0,
    originalSize: 0,
    gzipSize: 0,
    brotliSize: 0
  };
  const record = (result: CompressionResult) => {
    stats.originalSize += result.originalSize;
    if (result.skipped) {
      stats.skipped += 1;
      return;
    }
    stats.processed += 1;
    for (const name of ['gzip', 'brotli'] as const) {
      const outcome = result[name];
      if (outcome === 'exists') {
        stats[`${name}Skipped`] += 1;
      } else if (typeof outcome === 'number') {
        stats[`${name}Created`] += 1;
        stats[`${name}Size`] += outcome;
      }
    }
  };

  const queue = [...files];
  const workerUrl = new URL('./compression-worker.ts', import.meta.url);
  await Promise.all(
    Array.from(
      { length: workerCount },
      () =>
        new Promise<unknown>((resolve, reject) => {
          const worker = new Worker(workerUrl);
          const next = () => {
            const filePath = queue.shift();
            if (filePath) {
              const job: CompressionJob = { filePath, minSize, override };
              worker.postMessage(job);
            } else {
              worker.terminate().then(resolve, reject);
            }
          };
          worker.on('message', (result: CompressionResult) => {
            record(result);
            next();
          });
          worker.on('error', reject);
          next();
        })
    )
  );

  console.log(`Processed: ${stats.processed} files, skipped: ${stats.skipped} files (smaller than ${minSize} bytes)`);
  console.log(`Created: ${stats.gzipCreated} .gz files, ${stats.brotliCreated} .br files`);
  if (stats.gzipSkipped > 0 || stats.brotliSkipped > 0) {
    console.log(`Already there: ${stats.gzipSkipped} .gz files, ${stats.brotliSkipped} .br files`);
  }
  if (stats.gzipSize > 0) {
    console.log(`Gzip savings: ${((1 - stats.gzipSize / stats.originalSize) * 100).toFixed(1)}%`);
  }
  if (stats.brotliSize > 0) {
    console.log(`Brotli savings: ${((1 - stats.brotliSize / stats.originalSize) * 100).toFixed(1)}%`);
  }
}
