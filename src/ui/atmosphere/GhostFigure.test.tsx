import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { GhostDefs, ghostIds } from './GhostDefs';
import { GhostFigure } from './GhostFigure';
import type { GhostVariant } from './ghost-variant';

afterEach(cleanup);

const VARIANTS: readonly GhostVariant[] = ['wraith', 'spectre', 'lady'];

function drawn(variant: GhostVariant, echo = false): SVGGElement {
  const ids = ghostIds(`test-${variant}`);
  const { container } = render(
    <svg>
      <GhostDefs ids={ids} displace />
      <GhostFigure ids={ids} variant={variant} depth="near" scalePercent={100} echo={echo} />
    </svg>,
  );
  const figure = container.querySelector<SVGGElement>('.ghost-figure');
  if (figure === null) throw new Error('no figure');
  return figure;
}

describe('03-atmosphere film-style ghost figure', () => {
  for (const variant of VARIANTS) {
    it(`Req 5.2, 5.14, 5.15: the ${variant} has a torn hem, trailing wisps, two dark sockets and a gaping mouth`, () => {
      const figure = drawn(variant);
      expect(figure).toHaveClass(`ghost-figure--${variant}`);
      expect(figure).toHaveAttribute('aria-hidden', 'true');
      expect(figure.querySelectorAll('.ghost-tear').length).toBeGreaterThanOrEqual(7);
      const wisps = Array.from(figure.querySelectorAll('.ghost-wisp'));
      expect(wisps.length).toBeGreaterThanOrEqual(3);
      for (const wisp of wisps)
        expect(Number(wisp.getAttribute('data-length'))).toBeGreaterThanOrEqual(40);
      const sockets = Array.from(figure.querySelectorAll('.graveyard__ghost-eye .ghost-socket'));
      expect(sockets).toHaveLength(2);
      for (const socket of sockets) {
        expect(Number(socket.getAttribute('rx'))).toBeGreaterThanOrEqual(4);
        expect(Number(socket.getAttribute('rx'))).toBeLessThanOrEqual(5);
        expect(Number(socket.getAttribute('ry'))).toBeGreaterThanOrEqual(6);
        expect(Number(socket.getAttribute('ry'))).toBeLessThanOrEqual(8);
      }
      const mouth = figure.querySelector('.ghost-mouth');
      const tall = 2 * Number(mouth?.getAttribute('ry'));
      expect(tall).toBeGreaterThanOrEqual(variant === 'lady' ? 16 : 10);
      // The shared tatter filter tears the cloth and gives the outer glow.
      expect(figure.querySelector('.ghost-shroud')?.getAttribute('filter')).toMatch(
        /^url\(#.+-tatter\)$/,
      );
    });
  }

  it('Req 5.13: the lady has at least 6 strands of hair and a tilted head; the spectre raises two arms', () => {
    const lady = drawn('lady');
    expect(lady.querySelectorAll('.ghost-hair').length).toBeGreaterThanOrEqual(6);
    expect(lady.querySelector('.ghost-face')?.getAttribute('transform')).toMatch(/^rotate\(8 /);
    cleanup();
    expect(drawn('spectre').querySelectorAll('.ghost-arm')).toHaveLength(2);
  });

  it('Req 5.17: an Echo_Trail is the shroud only: no face, no filter and no sway', () => {
    const echo = drawn('wraith', true);
    expect(echo).toHaveClass('ghost-figure--echo');
    expect(echo.querySelector('.ghost-face')).toBeNull();
    expect(echo.querySelector('.ghost-shroud')).not.toHaveAttribute('filter');
    expect(echo.querySelector('[data-motion]')).toBeNull();
  });

  it('Req 5.15, 5.18: the shroud fades from 0.85 at the head to 0 at the tail, never above 0.85', () => {
    const ids = ghostIds('fade');
    const { container } = render(
      <svg>
        <GhostDefs ids={ids} displace={false} />
      </svg>,
    );
    const stops = Array.from(container.querySelectorAll(`[id="${ids.shroud}"] stop`), (stop) =>
      Number(stop.getAttribute('stop-opacity')),
    );
    expect(stops).toEqual([0.85, 0.6, 0]);
    expect(container.querySelector('feDisplacementMap')).toBeNull();
  });

  it('Req 5.16: each socket glows with a radial gradient of the socket colour, and the glow is a blur of 5 to 8 in ghost colour', () => {
    const ids = ghostIds('socket');
    const { container } = render(
      <svg>
        <GhostDefs ids={ids} displace />
        <GhostFigure ids={ids} variant="spectre" depth="near" scalePercent={100} />
      </svg>,
    );
    const glows = Array.from(container.querySelectorAll('.ghost-socket-glow'));
    expect(glows).toHaveLength(2);
    for (const glow of glows) expect(glow).toHaveAttribute('fill', `url(#${ids.socket})`);
    const gradient = container.querySelector(`[id="${ids.socket}"]`);
    expect(gradient?.tagName.toLowerCase()).toBe('radialgradient');
    for (const stop of Array.from(gradient?.querySelectorAll('stop') ?? [])) {
      expect(stop).toHaveClass('ghost-stop--socket');
    }
    const blur = Number(container.querySelector('feGaussianBlur')?.getAttribute('stdDeviation'));
    expect(blur).toBeGreaterThanOrEqual(5);
    expect(blur).toBeLessThanOrEqual(8);
    expect(container.querySelector('feFlood')).toHaveClass('ghost-flood');
  });
});
