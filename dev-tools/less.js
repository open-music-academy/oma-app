import Less from 'less';
import path from 'node:path';
import crypto from 'node:crypto';
import CleanCss from 'clean-css';
import { promisify } from 'node:util';
import { promises as fs } from 'node:fs';
import lessPluginGlob from 'less-plugin-glob';
import escapeStringRegexp from 'escape-string-regexp';
import LessPluginAutoprefix from 'less-plugin-autoprefix';
import LessPluginFixedFileImport from './less-plugin-fixed-file-import.js';

async function compileLess({ inputFile, outputFile, optimize, globalVars }) {
  const outputDir = path.dirname(outputFile);
  const sourceMapOutputFile = `${outputFile}.map`;
  const relativeSourceMapUrl = path.basename(sourceMapOutputFile);

  const lessInput = await fs.readFile(inputFile, 'utf8');
  const lessOutput = await Less.render(lessInput, {
    filename: inputFile,
    javascriptEnabled: true,
    globalVars,
    plugins: [
      new LessPluginFixedFileImport(),
      lessPluginGlob,
      new LessPluginAutoprefix({ browsers: ['last 2 versions', 'Safari >= 16.4'] })
    ],
    sourceMap: { sourceMapBasepath: process.cwd(), sourceMapURL: relativeSourceMapUrl, outputSourceFiles: true }
  });

  let finalResult;
  if (optimize) {
    const cleanCss = new CleanCss({ rebase: false, sourceMap: true, sourceMapInlineSources: true });
    const cleanCssOutput = await promisify(cleanCss.minify.bind(cleanCss))(lessOutput.css, lessOutput.map.toString());
    finalResult = {
      css: `${cleanCssOutput.styles}\n/*# sourceMappingURL=${relativeSourceMapUrl} */`,
      map: cleanCssOutput.sourceMap.toString()
    };
  } else {
    finalResult = {
      css: lessOutput.css,
      map: lessOutput.map.toString()
    };
  }

  const baseNameWithoutExtension = path.basename(inputFile, '.less');
  const hash = crypto.createHash('md5').update(finalResult.css).digest('hex').substring(0, 8).toUpperCase();

  const realOutputFile = outputFile.replace(/\[name\]/, baseNameWithoutExtension).replace(/\[hash\]/, hash);
  const realSourceMapOutputFile = sourceMapOutputFile
    .replace(/\[name\]/, baseNameWithoutExtension)
    .replace(/\[hash\]/, hash);
  const realRelativeSourceMapUrl = relativeSourceMapUrl
    .replace(/\[name\]/, baseNameWithoutExtension)
    .replace(/\[hash\]/, hash);

  finalResult.css = finalResult.css.replace(
    new RegExp(escapeStringRegexp(relativeSourceMapUrl)),
    realRelativeSourceMapUrl
  );

  // Less will fail if the output dir does not exist:
  await fs.mkdir(outputDir, { recursive: true });

  await Promise.all([
    fs.writeFile(realOutputFile, finalResult.css, 'utf8'),
    fs.writeFile(realSourceMapOutputFile, finalResult.map, 'utf8')
  ]);
}

export const less = {
  compile({ inputFile, outputFile, optimize = false, globalVars = {} }) {
    return compileLess({ inputFile, outputFile, optimize, globalVars });
  }
};
