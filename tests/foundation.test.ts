// @vitest-environment node
// The foundation spec (.kiro/specs/00-foundation) as repository facts: the files, the folder layout,
// the scripts, the tooling, the tokens and the README skeleton that every later module builds on.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { contrastRatio } from '../src/ui/a11y/contrast';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path: string): string =>
  readFileSync(resolve(repoRoot, path), 'utf8').replace(/\r\n/g, '\n');
const exists = (path: string): boolean => existsSync(resolve(repoRoot, path));

interface PackageJson {
  readonly scripts: Readonly<Record<string, string>>;
  readonly engines: Readonly<Record<string, string>>;
  readonly dependencies: Readonly<Record<string, string>>;
  readonly devDependencies: Readonly<Record<string, string>>;
}
const pkg = JSON.parse(read('package.json')) as PackageJson;
const gitignore = read('.gitignore').split('\n');
const readme = read('README.md');
const tokens = read('src/styles/tokens.css');

const TOKENS = {
  ink: '#0B0B14',
  fog: '#1B1B2E',
  bone: '#E8E2D0',
  ember: '#FF7A1A',
  ghost: '#7FE3D0',
  blood: '#C0392B',
  bloodText: '#FF6B5B',
} as const;

describe('00-foundation repository assets and scaffold', () => {
  it('Req 1.1, 1.2, 1.3: the MIT LICENSE and the steering documents stay, and specs and hooks live in .kiro', () => {
    expect(read('LICENSE')).toMatch(/^MIT License/);
    expect(read('LICENSE')).toContain('Permission is hereby granted, free of charge');
    for (const doc of ['product', 'tech', 'privacy', 'design-language']) {
      expect(exists(`.kiro/steering/${doc}.md`), doc).toBe(true);
    }
    expect(readdirSync(resolve(repoRoot, '.kiro/specs')).length).toBeGreaterThanOrEqual(4);
    expect(readdirSync(resolve(repoRoot, '.kiro/hooks')).length).toBeGreaterThan(0);
  });

  it('Req 1.4, 1.5, 1.6: .gitignore keeps its template entries, ignores node_modules and dist, and never ignores .kiro', () => {
    expect(gitignore[0]).toBe('# Logs');
    expect(gitignore).toContain('logs');
    expect(gitignore).toContain('node_modules/');
    expect(gitignore).toContain('dist');
    expect(gitignore.filter((line) => /\.kiro/i.test(line))).toEqual([]);
  });

  it('Req 2.1, 2.2, 2.3: package.json, TypeScript and Vite config sit at the root, TypeScript is strict and the build is static', () => {
    for (const file of ['package.json', 'tsconfig.json', 'tsconfig.app.json', 'vite.config.ts']) {
      expect(exists(file), file).toBe(true);
    }
    expect(read('tsconfig.app.json')).toMatch(/"strict":\s*true/);
    expect(pkg.scripts.build).toBe('tsc -b && vite build');
    const runtime = Object.keys(pkg.dependencies);
    expect(runtime.sort()).toEqual(['react', 'react-dom']);
  });

  it('Req 2.4, 9.6: index.html has the language, viewport and title, and only the local module script', () => {
    const html = read('index.html');
    expect(html).toContain('<html lang="en">');
    expect(html).toMatch(/<meta name="viewport" content="width=device-width/);
    expect(html).toContain('<title>Ledger Mortis</title>');
    expect(html.match(/<script/g)).toHaveLength(1);
    expect(html).toContain('<script type="module" src="/src/main.tsx"></script>');
    expect(html).not.toMatch(/https?:\/\//);
  });

  it('Req 2.5: the README documents integer minor units with an explicit currency', () => {
    expect(readme).toContain('Money is stored as an integer number of minor units');
    expect(readme).toContain('explicit currency code');
  });

  it('Req 3.1, 3.2, 3.3, 3.4: the folder layout exists and git tracks each folder with a .gitkeep', () => {
    for (const folder of [
      'src/core/model',
      'src/core/parsers',
      'src/core/analysis',
      'src/ui/graveyard',
      'src/ui/exorcism',
      'src/ui/import',
      'src/ui/a11y',
      'src/samples',
    ]) {
      expect(exists(`${folder}/.gitkeep`), folder).toBe(true);
    }
  });
});

describe('00-foundation tooling and scripts', () => {
  it('Req 5.1, 5.2, 5.3: Vitest finds the tests, with fast-check and React Testing Library installed', () => {
    const config = read('vite.config.ts');
    expect(config).toContain("environment: 'jsdom'");
    expect(config).toContain("include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.ts']");
    expect(pkg.devDependencies).toHaveProperty('vitest');
    expect(pkg.devDependencies).toHaveProperty('fast-check');
    expect(pkg.devDependencies).toHaveProperty('@testing-library/react');
    expect(read('vitest.setup.ts')).toContain('@testing-library/jest-dom');
  });

  it('Req 6.1, 6.2, 6.3: ESLint is set up for TypeScript and React with zero warnings, and Prettier is configured', () => {
    const eslint = read('eslint.config.js');
    expect(eslint).toContain("from 'typescript-eslint'");
    expect(eslint).toContain("from 'eslint-plugin-react-hooks'");
    expect(pkg.devDependencies).toHaveProperty('prettier');
    expect(exists('.prettierrc.json')).toBe(true);
    expect(pkg.scripts.lint).toBe('eslint . --max-warnings 0');
  });

  it('Req 5.4, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7: the npm scripts and the Node engines', () => {
    expect(pkg.scripts).toEqual({
      dev: 'vite',
      build: 'tsc -b && vite build',
      test: 'vitest run',
      lint: 'eslint . --max-warnings 0',
      format: 'prettier --write .',
    });
    expect(pkg.engines.node).toBe('^22.12.0 || ^24.0.0 || >=26.0.0');
  });

  it('Req 8.1, 8.2, 8.3: the placeholder property test lives in src/core and uses fast-check', () => {
    const placeholder = read('src/core/placeholder.property.test.ts');
    expect(placeholder).toContain("from 'fast-check'");
    expect(placeholder).toMatch(/fc\.assert\(/);
  });

  it('Req 12.1, 12.2, 12.3, 12.4: CI runs the format check, the lint, the tests and the build, and the dev script serves the app', () => {
    const ci = read('.github/workflows/ci.yml');
    for (const step of ['npx prettier --check .', 'npm run lint', 'npm test', 'npm run build']) {
      expect(ci, step).toContain(step);
    }
    expect(pkg.scripts.dev).toBe('vite');
    expect(read('src/main.tsx')).toContain("document.getElementById('root')");
  });
});

describe('00-foundation tokens, contrast and README skeleton', () => {
  it('Req 9.2, 9.3: tokens.css defines the design tokens and paints ink with bone text', () => {
    for (const [name, value] of [
      ['--ink', TOKENS.ink],
      ['--fog', TOKENS.fog],
      ['--bone', TOKENS.bone],
      ['--ember', TOKENS.ember],
      ['--ghost', TOKENS.ghost],
      ['--blood', TOKENS.blood],
      ['--blood-text', TOKENS.bloodText],
    ] as const) {
      expect(tokens.toLowerCase(), name).toContain(`${name}: ${value.toLowerCase()};`);
    }
    expect(tokens).toContain('--surface-bg: var(--ink);');
    expect(tokens).toContain('--surface-text: var(--bone);');
    expect(tokens).toMatch(
      /body \{[^}]*background: var\(--surface-bg\);[^}]*color: var\(--surface-text\);/,
    );
  });

  it('Req 10.1: tokens.css holds a reduced-motion rule', () => {
    expect(tokens).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('Req 10.2, 10.4, 10.5: every text token reaches 4.5:1 on ink and fog, and blood is too dark for normal text', () => {
    for (const text of [TOKENS.bone, TOKENS.ember, TOKENS.ghost, TOKENS.bloodText]) {
      for (const surface of [TOKENS.ink, TOKENS.fog]) {
        expect(contrastRatio(text, surface), `${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    expect(contrastRatio(TOKENS.blood, TOKENS.fog)).toBeLessThan(4.5);
  });

  it('Req 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7: the README describes the app, how to run it, its structure, privacy, Node, money and the disclosures', () => {
    for (const heading of [
      '## What it is',
      '## How to run',
      '## Project structure',
      '## Privacy',
      '## Money convention',
      '## Disclosures',
    ]) {
      expect(readme, heading).toContain(`\n${heading}\n`);
    }
    expect(readme).toContain('User transaction data never leaves the browser.');
    expect(readme).toContain(pkg.engines.node ?? '');
    expect(readme).toContain('npm run dev');
    expect(readme).toMatch(/newly created during the Kiroween 2026 submission period/);
    expect(readme).toContain('No pre-existing code from other projects is included.');
  });
});
