import { describe, expect, it } from 'vitest';
import { fogLevel } from './fog';

describe('fogLevel', () => {
  it('Req 5.1: rounds down a percentage', () => {
    expect(fogLevel(1, 3)).toBe(33);
    expect(fogLevel(50, 100)).toBe(50);
    expect(fogLevel(99, 100)).toBe(99);
  });

  it('Req 5.6: at or over the budget gives 100', () => {
    expect(fogLevel(100, 100)).toBe(100);
    expect(fogLevel(5000, 100)).toBe(100);
  });

  it('Req 5.7: a total of 0 gives 0', () => {
    expect(fogLevel(0, 100)).toBe(0);
  });

  it('Req 5.2: a budget below 1 is treated as 1', () => {
    expect(fogLevel(0, 0)).toBe(0);
    expect(fogLevel(1, 0)).toBe(100);
    expect(fogLevel(1, -50)).toBe(100);
  });
});
