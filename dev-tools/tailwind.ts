import path from 'node:path';
import crypto from 'node:crypto';
import { promises as fs } from 'node:fs';
import { Scanner } from '@tailwindcss/oxide';
import { compile, optimize } from '@tailwindcss/node';

// Compiles a Tailwind CSS entry (as @tailwindcss/cli does): the files named by its @source rules are scanned for
// class names, and only the utilities they use are written. "[hash]" in the output file name becomes a hash of
// the content.
type TailwindOptions = { inputFile: string; outputFile: string; minify?: boolean };

async function compileTailwind({ inputFile, outputFile, minify }: TailwindOptions) {
  const base = path.dirname(path.resolve(inputFile));
  const input = await fs.readFile(inputFile, 'utf8');
  const compiler = await compile(input, { base, from: path.resolve(inputFile), onDependency: () => {} });

  const sources = [...compiler.sources];
  if (compiler.root && compiler.root !== 'none') {
    sources.push({ ...compiler.root, negated: false });
  }
  const scanner = new Scanner({ sources });
  const css = optimize(compiler.build(scanner.scan()), { minify }).code;

  const hash = crypto.createHash('md5').update(css).digest('hex').substring(0, 8).toUpperCase();
  const realOutputFile = outputFile.replace(/\[hash\]/, hash);
  await fs.mkdir(path.dirname(realOutputFile), { recursive: true });
  await fs.writeFile(realOutputFile, css, 'utf8');
}

export const tailwind = {
  compile({ inputFile, outputFile, minify = false }: TailwindOptions) {
    return compileTailwind({ inputFile, outputFile, minify });
  }
};
