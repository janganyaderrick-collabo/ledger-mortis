import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { LandingDetails } from './LandingDetails';

afterEach(cleanup);

// Feature: 03-atmosphere, owner revision 4: the landing text lives inside Halloween vessels.
describe('03-atmosphere Landing_Details vessels', () => {
  it('Req 14.31: the three steps glow inside three jack-o-lanterns, in order', () => {
    render(<LandingDetails />);
    const list = document.querySelector('ol.landing-steps');
    expect(list).not.toBeNull();
    const items = list?.querySelectorAll(':scope > li') ?? [];
    expect(items).toHaveLength(3);
    const names = Array.from(items, (item) => item.querySelector('h3')?.textContent);
    expect(names).toEqual(['Summon', 'Séance', 'Exorcism']);
    for (const item of items) {
      expect(item).toHaveClass('vessel', 'vessel--pumpkin');
      const art = item.querySelector('svg.vessel__art');
      expect(art).toHaveAttribute('aria-hidden', 'true');
      expect(art?.querySelectorAll('.pumpkin__lobe')).toHaveLength(5);
      expect(art?.querySelectorAll('text, title, desc')).toHaveLength(0);
    }
  });

  it('Req 14.32: each legend item is written on the thing it explains', () => {
    render(<LandingDetails />);
    const items = Array.from(document.querySelectorAll('ul.landing-legend > li'));
    const pairs = items.map((item) => [
      Array.from(item.classList).find((name) => name.startsWith('vessel--')),
      item.querySelector('strong')?.textContent,
    ]);
    expect(pairs).toEqual([
      ['vessel--tomb', 'Tombstone size'],
      ['vessel--ghost', 'Ghost'],
      ['vessel--cauldron', 'Fog'],
      ['vessel--lantern', 'Soul Score'],
    ]);
    // The meaning is in words; the drawings and the face are hidden from assistive technology.
    for (const hidden of document.querySelectorAll('.vessel__rip, .vessel__face, .vessel__sizes')) {
      expect(hidden).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('Req 14.33: the privacy pledge is nailed into a coffin lid and keeps its heading', () => {
    render(<LandingDetails />);
    const heading = screen.getByRole('heading', { level: 2, name: 'Your secrets stay buried' });
    expect(heading.closest('.landing-pledge')).not.toBeNull();
    expect(heading.closest('.landing-pledge-grave')).not.toBeNull();
  });

  it('Req 14.26: the section keeps its headings, holds no control and no live region', () => {
    const { container } = render(<LandingDetails />);
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'How the séance works',
      'How to read the graveyard',
      'Your secrets stay buried',
    ]);
    expect(
      container.querySelectorAll('button, a, input, [role="status"], [aria-live]'),
    ).toHaveLength(0);
    // Every SVG id is unique, so the three pumpkins never share a gradient by accident.
    const ids = Array.from(container.querySelectorAll('[id]'), (element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
