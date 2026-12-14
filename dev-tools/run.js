// Runs one task of dev-tools/tasks.js: node dev-tools/run.js <task> [--args]. The package.json scripts call
// it, for example "pnpm build" or "pnpm e2e --spec rooms"; "node dev-tools/run.js" lists the tasks.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The tasks use paths relative to the application root
process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));

const tasks = await import('./tasks.js');
const taskName = process.argv[2];
const task = tasks[taskName];

if (typeof task !== 'function') {
  console.error(taskName ? `Unknown task: ${taskName}` : 'Usage: node dev-tools/run.js <task> [--args]');
  console.error(
    `Tasks: ${Object.keys(tasks)
      .filter(name => typeof tasks[name] === 'function')
      .sort()
      .join(', ')}`
  );
  process.exit(1);
}

const startTime = Date.now();
try {
  await task();
  console.log(`Finished '${taskName}' after ${((Date.now() - startTime) / 1000).toFixed(1)} s`);
} catch (error) {
  console.error(error);
  console.error(`'${taskName}' failed after ${((Date.now() - startTime) / 1000).toFixed(1)} s`);
  process.exit(1);
}
