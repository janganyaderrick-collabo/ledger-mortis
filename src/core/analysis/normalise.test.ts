import { describe, expect, it } from 'vitest';
import { collapseWhitespace, normaliseDescription } from './normalise';

describe('normaliseDescription', () => {
  it('Req 1.1: removes leading and trailing whitespace', () => {
    expect(normaliseDescription('  Gym \t\n')).toBe('gym');
  });

  it('Req 1.2: replaces every whitespace run with one space', () => {
    expect(normaliseDescription('Spectral \t  Streaming')).toBe('spectral streaming');
  });

  it('Req 1.3: lowercases ASCII letters and keeps other characters', () => {
    expect(normaliseDescription('CAFÉ Ünï-9')).toBe('cafÉ Ünï-9');
  });

  it('Req 1.4, 1.5: result is stable and clean', () => {
    const once = normaliseDescription('  A   B  ');
    expect(once).toBe('a b');
    expect(normaliseDescription(once)).toBe(once);
  });

  it('Req 1.6: returns text for the empty and whitespace-only inputs', () => {
    expect(normaliseDescription('')).toBe('');
    expect(normaliseDescription(' \u00a0\u3000 ')).toBe('');
  });

  it('Req 1.7: case and whitespace variants give the same result', () => {
    expect(normaliseDescription('Spectral  Streaming ')).toBe(
      normaliseDescription('spectral streaming'),
    );
  });
});

describe('collapseWhitespace', () => {
  it('Req 2.4: keeps the original letter case', () => {
    expect(collapseWhitespace('  Gloom   Gym ')).toBe('Gloom Gym');
  });
});
