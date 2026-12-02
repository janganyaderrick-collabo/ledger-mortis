import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { appStateReducer, initialState } from '../state/app-state';
import type { AppState } from '../state/app-state';
import { downloadCertificatePng } from './certificate-export';
import { installExportFakes } from './certificate-export.testkit';
import type { ExportFakes } from './certificate-export.testkit';
import { CERTIFICATE_ERROR_TEXT, DeathCertificate } from './DeathCertificate';

// jsdom has no canvas and no image decoding, so the button tests replace only the PNG function
// (the boundary). The SVG text builder is real. The export layer itself is tested with the fakes
// from certificate-export.testkit.ts for the canvas, the Image and the download link.
vi.mock('./certificate-export', () => ({ downloadCertificatePng: vi.fn() }));

const BUTTON = 'Download Death Certificate';

function stateWith(banishCount: number): AppState {
  let state = appStateReducer(initialState(), { type: 'load-sample', sample: 'csv' });
  const ghosts = state.views[0]?.ghosts ?? [];
  for (const ghost of ghosts.slice(0, banishCount)) {
    state = appStateReducer(state, { type: 'banish', ghostId: ghost.id });
  }
  return state;
}

const mockedPng = vi.mocked(downloadCertificatePng);
let fakes: ExportFakes | null = null;

beforeEach(() => {
  mockedPng.mockReset();
  mockedPng.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  fakes?.restore();
  fakes = null;
});

describe('02-graveyard DeathCertificate button, with canvas, Image and link fakes (Req 18.11)', () => {
  it('Req 14.1: is not shown before a ghost is banished', () => {
    render(<DeathCertificate state={stateWith(0)} />);
    expect(screen.queryByRole('button', { name: BUTTON })).toBeNull();
  });

  it('Req 14.1: is shown after one banish', () => {
    render(<DeathCertificate state={stateWith(1)} />);
    expect(screen.getByRole('button', { name: BUTTON })).toBeInTheDocument();
  });

  it('Req 20.12: sits on a strip that says the certificate holds no amount and no name', () => {
    render(<DeathCertificate state={stateWith(1)} />);
    const button = screen.getByRole('button', { name: BUTTON });
    expect(button).toHaveClass('death-certificate__button');
    expect(button.parentElement).toHaveClass('death-certificate');
    expect(
      screen.getByText(/shows only counts, ranges and your Soul Score, never an amount or a name/),
    ).toBeInTheDocument();
  });

  it('Req 14.2, 14.3, 14.4: click calls the PNG function with a private certificate SVG', async () => {
    const user = userEvent.setup();
    render(<DeathCertificate state={stateWith(2)} />);
    await user.click(screen.getByRole('button', { name: BUTTON }));
    expect(mockedPng).toHaveBeenCalledTimes(1);
    const svg = mockedPng.mock.calls[0]?.[0] ?? '';
    expect(svg).toContain('Ghosts banished: 2<');
    expect(svg).toContain('Ghosts found: 3<');
    expect(svg).not.toContain('Spectral');
    expect(svg.replace(/ xmlns="[^"]*"/, '')).not.toMatch(/\d{4}/);
  });

  it('Req 15.3, 14.2: keyboard activation with Enter and Space', async () => {
    const user = userEvent.setup();
    render(<DeathCertificate state={stateWith(1)} />);
    await user.tab();
    expect(screen.getByRole('button', { name: BUTTON })).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(mockedPng).toHaveBeenCalledTimes(2);
  });

  it('Req 14.11: a failed PNG shows the alert, and a retry clears it', async () => {
    const user = userEvent.setup();
    mockedPng.mockRejectedValueOnce(new Error('no canvas'));
    render(<DeathCertificate state={stateWith(1)} />);
    await user.click(screen.getByRole('button', { name: BUTTON }));
    expect(await screen.findByRole('alert')).toHaveTextContent(CERTIFICATE_ERROR_TEXT);
    await user.click(screen.getByRole('button', { name: BUTTON }));
    await waitFor(() => {
      expect(screen.queryByRole('alert')).toBeNull();
    });
  });

  it('Req 16.2, 14.12: makes no fetch call', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    render(<DeathCertificate state={stateWith(1)} />);
    await user.click(screen.getByRole('button', { name: BUTTON }));
    vi.unstubAllGlobals();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('02-graveyard downloadCertificatePng with fakes', () => {
  it('Req 14.2, 14.12: uses blob: URLs, downloads death-certificate.png, revokes every URL', async () => {
    const original =
      await vi.importActual<typeof import('./certificate-export')>('./certificate-export');
    fakes = installExportFakes();
    await original.downloadCertificatePng('<svg/>');
    expect(fakes.createdUrls.length).toBe(2);
    for (const url of fakes.createdUrls) expect(url.startsWith('blob:')).toBe(true);
    expect(fakes.downloads).toEqual([
      { href: fakes.createdUrls[1], name: 'death-certificate.png' },
    ]);
    expect([...fakes.revokedUrls].sort()).toEqual([...fakes.createdUrls].sort());
  });

  it('Req 14.11: rejects, and revokes the URL, when the image fails or the canvas has no context', async () => {
    const original =
      await vi.importActual<typeof import('./certificate-export')>('./certificate-export');
    fakes = installExportFakes({ imageFails: true });
    await expect(original.downloadCertificatePng('<svg/>')).rejects.toThrow();
    expect(fakes.revokedUrls).toEqual(fakes.createdUrls);
    fakes.restore();
    fakes = installExportFakes({ noContext: true });
    await expect(original.downloadCertificatePng('<svg/>')).rejects.toThrow();
    expect(fakes.downloads).toEqual([]);
    expect(fakes.revokedUrls).toEqual(fakes.createdUrls);
  });
});
