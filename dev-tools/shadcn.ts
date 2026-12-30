import os from 'node:os';
import path from 'node:path';
import { execa } from 'execa';
import { promises as fs } from 'node:fs';

// Adds shadcn/ui components to src/components/ui/ with the CLI of the shadcn version in package.json and the
// settings in components.json (style radix-nova, Tabler icons; D-053). The CLI expects a project with a path alias
// ("@/components/ui") and installs the packages a component needs, so it runs in a temporary project; the files it
// writes are then copied here with these changes only:
// - imports of other components become relative imports with the file extension ('./button.tsx'), as everywhere
//   in this code base (the server is compiled file by file and cannot resolve aliases);
// - files with JSX that do not import React get "import * as React from 'react'" (the code base uses the classic
//   JSX runtime, see tsconfig.json);
// - Biome formats them and applies its safe fixes; what else it reports is fixed by hand.
// The packages the components need are listed at the end, to be added with pnpm.
// The components in src/components/ui/ are adapted to Ant Design's look (D-060), so existing files are kept, also
// those the CLI adds as dependencies of a new component (dialog brings button); overwrite: true (pnpm ui:add
// --overwrite) replaces them with the generated version, whose differences then have to be merged by hand.
export async function addShadcnComponents(
  componentNames: string[],
  { overwrite = false }: { overwrite?: boolean } = {}
) {
  if (!componentNames.length) {
    throw new Error('Name the components to add, for example: pnpm ui:add button tooltip');
  }

  const appRoot = process.cwd();
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'oma-shadcn-'));
  try {
    const appPackageJson = JSON.parse(await fs.readFile(path.join(appRoot, 'package.json'), 'utf8'));
    const componentsJson = JSON.parse(await fs.readFile(path.join(appRoot, 'components.json'), 'utf8'));
    const tempComponentsJson = {
      ...componentsJson,
      tailwind: { ...componentsJson.tailwind, css: 'src/app.css' }
    };

    await fs.mkdir(path.join(tempDir, 'src'), { recursive: true });
    await Promise.all([
      fs.writeFile(
        path.join(tempDir, 'package.json'),
        JSON.stringify({
          name: 'oma-shadcn-temp',
          private: true,
          type: 'module',
          dependencies: {
            react: appPackageJson.dependencies.react,
            tailwindcss: appPackageJson.devDependencies.tailwindcss
          }
        })
      ),
      fs.writeFile(
        path.join(tempDir, 'tsconfig.json'),
        JSON.stringify({ compilerOptions: { baseUrl: '.', paths: { '@/*': ['./src/*'] } } })
      ),
      fs.writeFile(path.join(tempDir, 'components.json'), JSON.stringify(tempComponentsJson)),
      fs.writeFile(path.join(tempDir, 'src/app.css'), '@import "tailwindcss";\n')
    ]);

    await execa(
      process.execPath,
      ['./node_modules/shadcn/dist/index.js', 'add', ...componentNames, '--yes', '--overwrite', '--cwd', tempDir],
      { stdio: 'inherit' }
    );

    const sourceDir = path.join(tempDir, 'src/components/ui');
    const targetFolder = 'src/components/ui';
    const targetDir = path.join(appRoot, targetFolder);
    await fs.mkdir(targetDir, { recursive: true });
    const generatedFileNames = (await fs.readdir(sourceDir)).filter(fileName => fileName.endsWith('.tsx'));
    const existingFileNames = new Set(await fs.readdir(targetDir));
    const keptFileNames = overwrite ? [] : generatedFileNames.filter(fileName => existingFileNames.has(fileName));
    const fileNames = generatedFileNames.filter(fileName => !keptFileNames.includes(fileName));
    if (keptFileNames.length) {
      console.log(`Kept (adapted, D-060; --overwrite replaces them): ${keptFileNames.join(', ')}`);
    }
    if (!fileNames.length) {
      return;
    }
    for (const fileName of fileNames) {
      const content = await fs.readFile(path.join(sourceDir, fileName), 'utf8');
      await fs.writeFile(path.join(targetDir, fileName), adaptComponentSource(content), 'utf8');
    }

    const targetFiles = fileNames.map(fileName => path.join(targetFolder, fileName));
    const biomeResult = await execa(
      process.execPath,
      ['./node_modules/@biomejs/biome/bin/biome', 'check', '--write', ...targetFiles],
      { stdio: 'inherit', reject: false }
    );
    console.log(`Written: ${targetFiles.join(', ')}`);
    if (biomeResult.exitCode !== 0) {
      console.warn('Biome reports problems it cannot fix itself (above): fix them by hand');
    }

    const otherFiles = await listFiles(path.join(tempDir, 'src'));
    const unexpectedFiles = otherFiles.filter(file => !file.startsWith('components/ui/') && file !== 'app.css');
    if (unexpectedFiles.length) {
      console.warn(`Not copied (check whether they are needed): ${unexpectedFiles.join(', ')}`);
    }
    const css = await fs.readFile(path.join(tempDir, 'src/app.css'), 'utf8');
    if (css !== '@import "tailwindcss";\n') {
      console.warn(`The components need these additions to src/styles/theme.css:\n${css}`);
    }

    const tempPackageJson = JSON.parse(await fs.readFile(path.join(tempDir, 'package.json'), 'utf8'));
    const knownPackages = { ...appPackageJson.dependencies, ...appPackageJson.devDependencies };
    const missingPackages = Object.keys(tempPackageJson.dependencies || {}).filter(name => !(name in knownPackages));
    if (missingPackages.length) {
      console.warn(`The components need these packages: pnpm add ${missingPackages.join(' ')}`);
    }
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

function adaptComponentSource(content: string) {
  let result = content.replace(/(["'])@\/components\/ui\/([\w-]+)\1/g, "'./$2.tsx'");
  if (/<[A-Za-z]/.test(result) && !/import \* as React from ["']react["']/.test(result)) {
    result = `import * as React from 'react';\n${result}`;
  }
  return result;
}

async function listFiles(dir: string, prefix = ''): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(entry =>
      entry.isDirectory()
        ? listFiles(path.join(dir, entry.name), `${prefix}${entry.name}/`)
        : [`${prefix}${entry.name}`]
    )
  );
  return nested.flat();
}
