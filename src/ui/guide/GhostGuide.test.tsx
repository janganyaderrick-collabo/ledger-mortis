import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { GhostGuide } from './GhostGuide';

afterEach(cleanup);

describe('GhostGuide', () => {
  it('Req 11.1: shows exactly one role="status" element with the exact line', () => {
    render(<GhostGuide guideState="summon" ghostCount={0} />);
    const statuses = screen.getAllByRole('status');
    expect(statuses).toHaveLength(1);
    expect(statuses[0]).toHaveTextContent(
      "Paste your money. I won't tell anyone. Then tap Summon, or tap Try with haunted sample data.",
    );
    expect(statuses[0]?.textContent).toBe(
      "Paste your money. I won't tell anyone. Then tap Summon, or tap Try with haunted sample data.",
    );
  });

  it('Req 11.6: shows the singular ghosts-found line for one ghost', () => {
    render(<GhostGuide guideState="ghosts-found" ghostCount={1} />);
    expect(screen.getByRole('status').textContent).toBe(
      '1 ghost found. It has been haunting you for months. Tap Banish to send it away.',
    );
  });

  it('Req 11.7: shows the plural ghosts-found line for three ghosts', () => {
    render(<GhostGuide guideState="ghosts-found" ghostCount={3} />);
    expect(screen.getByRole('status').textContent).toBe(
      '3 ghosts found. They have been haunting you for months. Tap Banish on a ghost to send it away.',
    );
  });

  it('Req 11.1: the line changes when the Guide_State changes, still one status', () => {
    const { rerender } = render(<GhostGuide guideState="banished" ghostCount={3} />);
    rerender(<GhostGuide guideState="all-banished" ghostCount={3} />);
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status').textContent).toBe(
      'All ghosts banished. Your wallet is at peace. Tap Download Death Certificate to show it off, or Start over.',
    );
  });

  it('Req 11.12: the SVG icon is hidden from assistive technology', () => {
    const { container } = render(<GhostGuide guideState="summon" ghostCount={0} />);
    const svgs = container.querySelectorAll('svg');
    expect(svgs).toHaveLength(1);
    expect(svgs[0]).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('status').querySelector('svg')).toBeNull();
  });

  it('Req 15.8: Lights-On mode uses only the two surface tokens', () => {
    const { container } = render(<GhostGuide guideState="summon" ghostCount={0} lightsOn />);
    const html = container.innerHTML;
    expect(html).toContain('var(--surface-bg)');
    expect(html).toContain('var(--surface-text)');
    expect(html).not.toMatch(/--(ink|fog|bone|ember|ghost|blood)/u);
  });

  it('Req 15.10: dark mode uses token variables only, no hard-coded colour', () => {
    const { container } = render(<GhostGuide guideState="summon" ghostCount={0} />);
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/iu);
  });
});
