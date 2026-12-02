// @vitest-environment node
// Turns the requirement coverage check into a test. Every acceptance criterion of every spec in
// .kiro/specs that is not superseded must be named ("Req N.M") by a test of that same spec. A tag
// belongs to a spec when its line names the spec ("03-atmosphere"), else when the top-level
// describe block names it, else by the folder of the test file (OWNERS below). The other blocks
// check the repository facts that the specs ask of the README, the task lists and the code scope.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { addMoney, buildCurrencyViews, createMoney } from '../src/core/index';
import { buildCertificateSvgText } from '../src/core/analysis/certificate-text';
import { VOICE_RECIPES } from '../src/ui/audio/voice-recipes';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SPECS = ['00-foundation', '01-parsers', '02-graveyard', '03-atmosphere'] as const;
type Spec = (typeof SPECS)[number];

// The test files that belong to a spec when neither the title nor the describe block names one.
// src/ui serves both 02-graveyard and 03-atmosphere, so it has no owner: every describe block there
// names its spec, and a title names another spec right before its tags ("03-atmosphere Req 5.12").
const OWNERS: Readonly<Record<Spec, readonly RegExp[]>> = {
  '00-foundation': [/^tests\/repo-conformance\./, /^src\/core\/placeholder\./],
  '01-parsers': [
    /^src\/core\/(model|parsers)\//,
    /^src\/core\/index\./,
    /^src\/samples\//,
    /^tests\/eslint-purity\./,
  ],
  '02-graveyard': [
    /^src\/core\/analysis\//,
    /^tests\/(contrast-tokens|graveyard-css|network-scan)\./,
  ],
  '03-atmosphere': [
    /^tests\/(atmosphere-assets|audio-assets|graveyard-atmosphere-css|graveyard-contrast)\./,
    /^tests\/(landing-contrast|landing-css|realm-contrast|scene-token-contrast)\./,
    /^tests\/(network-scan|no-brand-names|no-fs-import)\./,
  ],
};

// Criteria that no automated test can decide: the scope of a module at the time it was merged.
// They were checked by review when the module was merged (and the parser task list names them).
const INSPECTED: Readonly<Record<Spec, Readonly<Record<string, string>>>> = {
  '00-foundation': {
    '13.1': 'Module 0 held no parser, analysis or graveyard code when it was merged (PR 1).',
    '13.2': 'Module 0 was limited to the scaffold, layout, tooling, landing screen and README.',
  },
  '01-parsers': {
    '19.3': 'Module 1 added no package; later modules own the packages added since.',
    '19.7': 'Module 1 touched only the files its scope lists; later modules changed others.',
  },
  '02-graveyard': {
    '17.6': 'Module 2 added no package and left eslint.config.js alone at its merge.',
    '17.11': 'Every Module 2 task was reviewed for changes outside its scope.',
  },
  '03-atmosphere': {
    '10.3':
      'The first viewport at 1366x768, 1440x900 and 390x844 needs real layout; it was checked with headless Chrome screenshots, and jsdom has no layout.',
    '12.6':
      'Module 3 added no package and no eslint.config.js change (their last changes are Module 0 to 1 commits); CI runs the lint with zero warnings.',
  },
};

function read(path: string): string {
  return readFileSync(resolve(repoRoot, path), 'utf8').replace(/\r\n/g, '\n');
}

function files(dir: string, pattern: RegExp): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return files(full, pattern);
    return pattern.test(name) ? [full] : [];
  });
}

const rel = (file: string): string => relative(repoRoot, file).replace(/\\/g, '/');
const sources = (dir: string): string[] =>
  files(resolve(repoRoot, dir), /\.tsx?$/).filter((f) => !/\.test\.tsx?$|\.testkit\.ts$/.test(f));
const testFiles = [
  ...files(resolve(repoRoot, 'src'), /\.test\.tsx?$/),
  ...files(resolve(repoRoot, 'tests'), /\.test\.ts$/),
].map(rel);

const specNamedIn = (text: string): Spec | null =>
  SPECS.find((spec) => text.includes(spec)) ?? null;

function criterionIds(list: string): string[] {
  const ids = Array.from(list.matchAll(/\d+\.\d+/g), (match) => match[0]);
  for (const range of list.matchAll(/(\d+)\.(\d+)\s*to\s*(\d+)\.(\d+)/g)) {
    if (range[1] !== range[3]) continue;
    for (let k = Number(range[2]) + 1; k < Number(range[4]); k += 1) ids.push(`${range[1]}.${k}`);
  }
  return ids;
}

// A test or describe title, a title on its own line, or a row of an it.each table. Comments and
// code never count as a tag.
const TITLE_LINE = /^\s*(?:(?:it|test|describe)(?:\.each)?\(\s*['"`]|\[?\s*['"`])/;

// The criteria that the test titles of each spec name. A spec named right before "Req" wins, then
// the spec named by the top-level describe block, then the owners of the file's folder.
function taggedBySpec(): Readonly<Record<Spec, Set<string>>> {
  const tagged: Record<Spec, Set<string>> = {
    '00-foundation': new Set(),
    '01-parsers': new Set(),
    '02-graveyard': new Set(),
    '03-atmosphere': new Set(),
  };
  for (const file of testFiles) {
    const owners = SPECS.filter((spec) => OWNERS[spec].some((pattern) => pattern.test(file)));
    let block: Spec | null = null;
    for (const line of read(file).split('\n')) {
      if (/^describe\(/.test(line)) block = specNamedIn(line);
      if (!TITLE_LINE.test(line)) continue;
      for (const tag of line.matchAll(/Req[^\n'"`]*?((?:\d+\.\d+(?:\s*(?:,|and|to)\s*)?)+)/g)) {
        const before = line.slice(Math.max(0, (tag.index ?? 0) - 16), tag.index ?? 0);
        const named = specNamedIn(before) ?? block;
        for (const spec of named === null ? owners : [named]) {
          for (const id of criterionIds(tag[1] ?? '')) tagged[spec].add(id);
        }
      }
    }
  }
  return tagged;
}

interface Criterion {
  readonly id: string;
  readonly superseded: boolean;
}

function criteria(spec: Spec): Criterion[] {
  const found: Criterion[] = [];
  let requirement: string | null = null;
  for (const line of read(`.kiro/specs/${spec}/requirements.md`).split('\n')) {
    const heading = /^### Requirement (\d+)/.exec(line);
    if (heading) {
      requirement = heading[1] ?? null;
      continue;
    }
    if (/^## /.test(line) && !/^## Requirements/.test(line)) requirement = null;
    const item = /^(\d+)\. (.*)/.exec(line);
    if (requirement !== null && item) {
      found.push({
        id: `${requirement}.${item[1] ?? ''}`,
        superseded: /^\((Superseded|Removed)/i.test(item[2] ?? ''),
      });
    }
  }
  return found;
}

function section(markdown: string, heading: string): string {
  const start = markdown.indexOf(`\n${heading}\n`);
  if (start === -1) return '';
  const rest = markdown.slice(start + heading.length + 2);
  const next = rest.search(/\n## /);
  return next === -1 ? rest : rest.slice(0, next);
}

const readme = read('README.md');
const structure =
  /```text\n([\s\S]*?)\n```/.exec(section(readme, '## Project structure'))?.[1] ?? '';

describe('requirement coverage of every spec, by spec', () => {
  const tagged = taggedBySpec();
  for (const spec of SPECS) {
    it(`01-parsers Req 22.1, 22.2 and 03-atmosphere Req 13.1: every live criterion of ${spec} is named in the title of a test of ${spec}, or listed for inspection`, () => {
      const list = criteria(spec);
      expect(list.length).toBeGreaterThan(50);
      const inspected = INSPECTED[spec];
      for (const id of Object.keys(inspected)) {
        expect(
          list.find((c) => c.id === id && !c.superseded),
          `${spec} ${id}`,
        ).toBeDefined();
      }
      const missing = list
        .filter((c) => !c.superseded && !tagged[spec].has(c.id) && !(c.id in inspected))
        .map((c) => c.id);
      expect(missing, `${spec} criteria with no "Req N.M" test of their own spec`).toEqual([]);
    });
  }
});

describe('01-parsers tests, scope and README', () => {
  const coreSources = sources('src/core');
  const parserSources = coreSources.filter((file) => /[\\/](model|parsers)[\\/]/.test(file));
  const parserTests = files(resolve(repoRoot, 'src/core'), /\.test\.ts$/).filter((file) =>
    /[\\/](model|parsers)[\\/]/.test(file),
  );

  it('Req 22.3: every parser module has fast-check properties next to it', () => {
    for (const module of ['csv-reader', 'csv-parser', 'sms-parser', 'detect', 'import-text']) {
      expect(read(`src/core/parsers/${module}.test.ts`), module).toMatch(/fc\.assert\(/);
    }
  });

  it('Req 20.1: every model module has fast-check properties, and no property runs fewer than 100 cases', () => {
    for (const module of ['money', 'calendar', 'masking', 'chars', 'ids']) {
      const tests = parserTests.filter((file) => file.includes(`${module}.`));
      expect(
        tests.some((file) => /fc\.assert\(/.test(readFileSync(file, 'utf8'))),
        module,
      ).toBe(true);
    }
    for (const file of parserTests) {
      for (const runs of readFileSync(file, 'utf8').matchAll(/numRuns:\s*(\d+)/g)) {
        expect(Number(runs[1]), rel(file)).toBeGreaterThanOrEqual(100);
      }
    }
  });

  it('Req 22.4, 18.13: lint rules and repository facts have their own test files, and lint is not relied on for Number(text)', () => {
    expect(read('tests/eslint-purity.test.ts')).toMatch(/Req 18\./);
    expect(read('tests/repo-conformance.test.ts')).toMatch(/describe\('repository conformance'/);
    // Lint bans parseFloat; it cannot tell a decimal string from an integer one, so Number(...)
    // on decimal text is left to the Amount_Grammar of Requirement 2 and its property tests.
    expect(read('eslint.config.js')).toMatch(/parseFloat/);
    expect(read('src/core/model/money.property.test.ts')).toMatch(/fc\.assert\(/);
  });

  it('Req 22.5: the parser task list names the criteria that only an inspection can decide', () => {
    expect(read('.kiro/specs/01-parsers/tasks.md')).toContain('Inspection (Requirement 22.5)');
  });

  it('Req 20.13: the test helpers of the core use none of the forbidden names', () => {
    for (const file of files(resolve(repoRoot, 'src/core'), /\.testkit\.ts$/)) {
      const code = readFileSync(file, 'utf8').replace(/\/\/[^\n]*/g, '');
      expect(code, rel(file)).not.toMatch(
        /Math\.random|\bDate\(|\bDate\.|performance\.|crypto|parseFloat/,
      );
    }
  });

  it('Req 7.8, 19.2, 19.8: the core names no brand and uses no React, browser, network or storage API', () => {
    expect(coreSources.length).toBeGreaterThan(20);
    for (const file of coreSources) {
      const text = readFileSync(file, 'utf8');
      expect(text, rel(file)).not.toMatch(/\bm-?pesa\b|\bsafaricom\b|\bkiro/i);
      expect(text, rel(file)).not.toMatch(/from 'react|\bwindow\.|\bdocument\.|\bfetch\(/);
      expect(text, rel(file)).not.toMatch(/localStorage|sessionStorage|indexedDB|XMLHttpRequest/);
    }
  });

  it('Req 19.4, 19.5, 19.6: model, parser and sample code sit in their folders, each test beside its source, and the .gitkeep files stay', () => {
    for (const file of ['src/core/model/money.ts', 'src/core/parsers/csv-parser.ts']) {
      expect(read(file).length, file).toBeGreaterThan(0);
    }
    expect(read('src/samples/csv-sample.ts').length).toBeGreaterThan(0);
    for (const test of parserTests) {
      const source = test.replace(/\.property\.test\.ts$|\.test\.ts$/, '.ts');
      expect(statSync(source).isFile(), rel(test)).toBe(true);
    }
    for (const folder of ['src/core/model', 'src/core/parsers', 'src/samples']) {
      expect(readdirSync(resolve(repoRoot, folder)), folder).toContain('.gitkeep');
    }
  });

  it('Req 23.1, 23.2: model and parsers import no analysis code and no React', () => {
    expect(parserSources.length).toBeGreaterThan(10);
    for (const file of parserSources) {
      const text = readFileSync(file, 'utf8');
      expect(text, rel(file)).not.toMatch(/from '\.\.\/analysis/);
      expect(text, rel(file)).not.toMatch(/from 'react/);
    }
    expect(files(resolve(repoRoot, 'src/core'), /\.tsx$/)).toEqual([]);
  });

  it('Req 23.3: the core persists nothing', () => {
    for (const file of coreSources) {
      expect(readFileSync(file, 'utf8'), rel(file)).not.toMatch(
        /localStorage|sessionStorage|indexedDB|document\.cookie/,
      );
    }
  });

  it('Req 23.4: the only import formats are CSV and mobile-money SMS', () => {
    expect(read('src/core/model/types.ts')).toContain(
      "export type FormatId = 'csv' | 'mobile-money-sms' | 'unknown';",
    );
    for (const file of parserSources) {
      expect(readFileSync(file, 'utf8'), rel(file)).not.toMatch(/\bpdf\b|\bxlsx?\b|spreadsheet/i);
    }
  });

  it('Req 23.6: there is no currency conversion: money in two currencies is never added', () => {
    expect(() => addMoney(createMoney(100, 'USD'), createMoney(100, 'EUR'))).toThrow();
    for (const file of coreSources) {
      expect(readFileSync(file, 'utf8'), rel(file)).not.toMatch(
        /exchange ?rate|convert(Currency|Money)/i,
      );
    }
  });

  it('Req 21.3, 21.4, 21.5: the structure block lists the core folders, the core API and the samples, never "empty, reserved", and the conformance test checks every path', () => {
    for (const entry of ['model/', 'parsers/', 'analysis/', 'index.ts', 'samples/']) {
      expect(structure, entry).toContain(entry);
    }
    expect(readme).not.toContain('empty, reserved');
    expect(read('tests/repo-conformance.test.ts')).toContain('but it does not exist');
  });

  it('Req 21.6: "Money convention" describes the Money type, the exponent rule and the ban on floats', () => {
    const money = section(readme, '## Money convention');
    for (const fact of [
      '`Money` type',
      '`minor`',
      '`currency`',
      '0 for JPY, KRW, UGX and RWF',
      'floating-point',
    ]) {
      expect(money, fact).toContain(fact);
    }
  });

  it('Req 21.8: the README documents the masking and SMS name limits, the amount limit, the formats and the import options', () => {
    const limits = section(readme, '## Import parsing and known limits');
    for (const fact of [
      '[number]',
      'A single space or a single hyphen joins',
      'Date-like groups',
      'glued to a name is masked, not dropped',
      'trailing group',
      '100,000,000,000 minor units',
      '"CSV" and "Mobile-money SMS"',
      '`format`: `"auto"`',
      '`defaultCurrency`: `"USD"`',
      '`dateOrder`: `"dmy"`',
    ]) {
      expect(limits, fact).toContain(fact);
    }
  });

  it('Req 21.9: "Built with Kiro" names the parser spec, the parsing steering file and every hook file', () => {
    const story = section(readme, '## Built with Kiro');
    expect(story).toContain('01-parsers');
    expect(story).toContain('parsing.md');
    for (const hook of readdirSync(resolve(repoRoot, '.kiro/hooks'))) expect(story).toContain(hook);
  });

  it('Req 21.10: the README has no absolute URL and names no mobile-money service or bank', () => {
    expect(readme).not.toMatch(/https?:\/\//);
    expect(readme).not.toMatch(/\bm-?pesa\b|\bsafaricom\b/i);
  });

  it('Req 21.11, 21.12: the README keeps "integer", "minor units", the Node range and a two-space structure block', () => {
    expect(readme).toContain('integer');
    expect(readme).toContain('minor units');
    expect(structure).not.toBe('');
    for (const line of structure.split('\n').filter((l) => l.trim() !== '')) {
      expect((line.length - line.trimStart().length) % 2, line).toBe(0);
    }
  });

  it('Req 21.13: the README states the CSV header rule, the debit and credit rule and the digit grouping limit', () => {
    expect(readme).toContain('The CSV header must be the first non-blank line.');
    expect(readme).toContain('needs exactly one filled cell per row');
    expect(readme).toContain('Two spaces, dots or slashes do not.');
  });
});

describe('02-graveyard architecture, scope and README', () => {
  const analysis = sources('src/core/analysis');
  const ui = sources('src/ui');

  it('Req 4.8: sums beyond the safe integer range still give a result without throwing', () => {
    const huge = Number.MAX_SAFE_INTEGER - 10;
    const row = (day: string, index: number) => ({
      id: `big-${String(index)}`,
      occurredOn: `2026-0${day}`,
      amount: { minor: -huge, currency: 'USD' },
      description: 'Crypt Cafe',
      source: 'csv' as const,
    });
    const transactions = ['1-03', '2-03', '3-03', '3-04'].map(row);
    expect(() => buildCurrencyViews({ format: 'csv', transactions, issues: [] })).not.toThrow();
  });

  it('Req 4.9, 17.10: the analysis uses no float parsing, no Date and no fractional division of money', () => {
    expect(analysis.length).toBeGreaterThan(8);
    for (const file of analysis) {
      const code = readFileSync(file, 'utf8').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '');
      expect(code, rel(file)).not.toMatch(/parseFloat|toFixed|\bDate\b|\bNumber\(/);
      if (!file.endsWith('int-math.ts')) expect(code, rel(file)).not.toMatch(/[\w)\]] \/ [\w(]/);
    }
  });

  it('Req 14.13: the certificate SVG text is built by a pure function with no canvas', () => {
    const svg = buildCertificateSvgText({
      tombstoneCount: 6,
      ghostsFoundCount: 3,
      ghostsBanishedCount: 1,
      ghostShareBucket: '10% to 24%',
      fogBucket: 'misty',
      soulScore: 72,
    });
    expect(svg.startsWith('<svg')).toBe(true);
    expect(read('src/core/analysis/certificate-text.ts')).not.toMatch(/canvas|document|Image\(/);
  });

  it('Req 16.7: the samples and the analysis hold no real number and no brand name', () => {
    for (const file of [...sources('src/samples'), ...analysis]) {
      const text = readFileSync(file, 'utf8');
      expect(text, rel(file)).not.toMatch(/\bm-?pesa\b|\bsafaricom\b|\bkiro/i);
    }
    for (const file of sources('src/samples')) {
      expect(readFileSync(file, 'utf8'), rel(file)).not.toMatch(/\d{7,}/);
    }
  });

  it('Req 17.1, 17.7: the core lint rules ban Date and crypto, and lint allows no warning', () => {
    const eslint = read('eslint.config.js');
    expect(eslint).toContain("'Date'");
    expect(eslint).toContain("'crypto'");
    expect(read('package.json')).toContain('"lint": "eslint . --max-warnings 0"');
  });

  it('Req 17.2, 17.3: the analysis imports only the model and itself, and has no any', () => {
    for (const file of analysis) {
      const text = readFileSync(file, 'utf8');
      for (const from of text.matchAll(/from '([^']+)'/g)) {
        expect(from[1], rel(file)).toMatch(/^\.\/|^\.\.\/model\//);
      }
      expect(text, rel(file)).not.toMatch(/:\s*any\b|as any\b/);
    }
  });

  it('Req 17.4, 17.5: the UI takes the analysis from src/core, and the reducer in src/ui/state imports the importer and the samples', () => {
    for (const file of ui) {
      expect(readFileSync(file, 'utf8'), rel(file)).not.toMatch(
        /function (soulScore|fogLevel|yearlySavings|detectGhosts|groupOutflows|buildCurrencyViews)\b/,
      );
    }
    const reducer = read('src/ui/state/app-state.ts');
    expect(reducer).toMatch(/from '\.\.\/\.\.\/core\/index'/);
    expect(reducer).toContain('importText');
    expect(reducer).toMatch(/from '\.\.\/\.\.\/samples\//);
  });

  it('Req 17.9: the core API exports the analysis functions', () => {
    const index = read('src/core/index.ts');
    for (const name of [
      'buildCurrencyViews',
      'soulScore',
      'fogLevel',
      'yearlySavings',
      'savingsTotal',
    ]) {
      expect(index, name).toContain(name);
    }
  });

  it('Req 18.10: CI keeps the lint, the tests and the build together', () => {
    const ci = read('.github/workflows/ci.yml');
    for (const step of ['npm run lint', 'npm test', 'npm run build'])
      expect(ci, step).toContain(step);
  });

  it('Req 9.10: the Import_Screen reads no file and asks for no clipboard permission', () => {
    for (const file of sources('src/ui/import')) {
      expect(readFileSync(file, 'utf8'), rel(file)).not.toMatch(
        /type="file"|onDrop|FileReader|clipboard|dataTransfer/i,
      );
    }
  });

  it('Req 18.13: the graveyard spec is split into about ten coarse tasks', () => {
    const tasks = read('.kiro/specs/02-graveyard/tasks.md').match(/^- \[[ x]\] \d+\. /gm) ?? [];
    expect(tasks.length).toBeGreaterThanOrEqual(8);
    expect(tasks.length).toBeLessThanOrEqual(14);
  });

  it('Req 19.1, 19.4, 19.6: the README describes the flow, the two sample buttons, the private certificate and the privacy promise', () => {
    for (const fact of ['**Summon.**', '**Seance and Exorcism.**', '(CSV)', '(Mobile-money SMS)']) {
      expect(readme, fact).toContain(fact);
    }
    expect(readme).toContain('shows only counts, ranges and the Soul Score');
    expect(readme).toContain('User transaction data never leaves the browser.');
  });

  it('Req 19.2, 19.3: the README documents the rules behind the numbers and the known limits', () => {
    for (const fact of [
      'in at least 3 consecutive months',
      'monthly amount times 12',
      'percentage of the budget',
      '100 minus the share of an average month',
      'The budget starts at your average month',
      'you pick one graveyard at a time',
      'At most 12 tombstones are drawn',
      'Monthly averages use whole months',
      'A ghost needs an equal amount every month',
      'Nothing is saved between visits',
    ]) {
      expect(readme, fact).toContain(fact);
    }
  });

  it('Req 19.5, 19.7: the README lists what is out of scope, and the code implements none of it', () => {
    const scope = readme.split('\n').find((line) => line.startsWith('Out of scope:')) ?? '';
    for (const item of [
      'persistence',
      'other import formats',
      'currency conversion',
      'haunted-house view',
      'sharing to social sites',
    ]) {
      expect(scope, item).toContain(item);
    }
    for (const file of [...analysis, ...ui]) {
      expect(readFileSync(file, 'utf8'), rel(file)).not.toMatch(
        /localStorage|navigator\.share|daysUnderBudget|litWindow|convertCurrency/,
      );
    }
  });

  it('Req 19.11: the structure block lists the graveyard, exorcism, import, guide and state folders and the graveyard tests', () => {
    for (const entry of [
      'graveyard/',
      'exorcism/',
      'import/',
      'guide/',
      'state/',
      'analysis/',
      'graveyard-css.test.ts',
      'contrast-tokens.test.ts',
    ]) {
      expect(structure, entry).toContain(entry);
    }
  });

  it('Req 19.9, 19.10, 19.12, 19.13: the README keeps its checked words and headings, every listed path exists, and nothing is "reserved for a later module"', () => {
    expect(readme).toContain('minor units');
    for (const heading of [
      '## What it is',
      '## Privacy',
      '## Requirements',
      '## How to run',
      '## License',
    ]) {
      expect(readme, heading).toContain(`\n${heading}\n`);
    }
    expect(read('tests/repo-conformance.test.ts')).toContain('lists only paths that exist');
    expect(readme).not.toContain('reserved for a later module');
  });
});

describe('03-atmosphere tests and README', () => {
  it('Req 13.12: tests use no randomness outside fast-check and no real clock, and the audio tests use a fake context', () => {
    for (const file of files(resolve(repoRoot, 'src'), /\.test\.tsx?$/)) {
      expect(readFileSync(file, 'utf8'), rel(file)).not.toMatch(
        /Math\.random\(|Date\.now\(|new Date\(|performance\.now\(/,
      );
    }
    expect(read('src/ui/audio/voice-engine.test.ts')).toContain('FakeAudioContext');
  });

  it('Req 17.5: the voices are the only sound: one module makes the audio context, and the cues are the four voices', () => {
    const makers = sources('src').filter((file) =>
      /new (window\.)?AudioContext\(/.test(readFileSync(file, 'utf8')),
    );
    expect(makers.map(rel)).toEqual(['src/ui/audio/voice.tsx']);
    expect(Object.keys(VOICE_RECIPES).sort()).toEqual(['banish', 'enter', 'gate', 'reveal']);
  });

  it('Req 12.4: every animation runs in CSS: the UI uses no requestAnimationFrame, setInterval or setTimeout', () => {
    for (const file of sources('src/ui')) {
      expect(readFileSync(file, 'utf8'), rel(file)).not.toMatch(
        /requestAnimationFrame|setInterval|setTimeout/,
      );
    }
  });

  it('Req 12.5, 12.7: the UI loads nothing from the network, stores nothing, and keeps the network and style scans', () => {
    for (const file of sources('src/ui')) {
      const text = readFileSync(file, 'utf8').split('http://www.w3.org/2000/svg').join('');
      expect(text, rel(file)).not.toMatch(
        /\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage|indexedDB|document\.cookie|https?:\/\/|@font-face/,
      );
    }
    expect(read('tests/network-scan.test.ts')).toContain("describe('network and storage scan'");
    expect(read('tests/graveyard-css.test.ts').length).toBeGreaterThan(0);
  });

  it('Req 13.13: the structure block lists every source folder of the UI and every file under tests/', () => {
    for (const entry of readdirSync(resolve(repoRoot, 'src/ui'), { withFileTypes: true })) {
      if (entry.isDirectory()) expect(structure, entry.name).toContain(`    ${entry.name}/`);
    }
    for (const test of readdirSync(resolve(repoRoot, 'tests')))
      expect(structure, test).toContain(test);
  });

  it('Req 13.14, 13.22: "Atmosphere and sound" describes the gate, the entrance, the stage, Banish, the calm ending and the voices', () => {
    const atmosphere = section(readme, '## Atmosphere and sound');
    for (const fact of [
      'The gate.',
      'The entrance.',
      'séance room',
      'Grave mist rises',
      'roam',
      'Banish',
      'calm ending',
      'Web Audio API',
      'Mute the ghosts',
      'prefers-reduced-motion',
    ]) {
      expect(atmosphere, fact).toContain(fact);
    }
  });

  it('Req 13.15: the README documents the drawing and motion limits', () => {
    const atmosphere = section(readme, '## Atmosphere and sound');
    for (const fact of [
      'at most 12 tombstones',
      'at most 8 ghosts roam',
      'at most 100 animated elements',
      'the gate at most 72',
      'lighter effect tier',
      'mute choice is not saved',
    ]) {
      expect(atmosphere, fact).toContain(fact);
    }
  });

  it('Req 13.16: the README keeps the checked headings, the privacy statement and the Node range', () => {
    const engines = (JSON.parse(read('package.json')) as { engines: { node: string } }).engines
      .node;
    expect(readme).toContain(engines);
    expect(readme).toContain('User transaction data never leaves the browser.');
    for (const heading of [
      '## Design tokens',
      '## Money convention',
      '## Built with Kiro',
      '## Disclosures',
    ]) {
      expect(readme, heading).toContain(`\n${heading}\n`);
    }
  });
});
