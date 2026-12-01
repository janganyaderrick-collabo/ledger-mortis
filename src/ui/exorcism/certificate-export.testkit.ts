import { vi } from 'vitest';

// Test-only fakes for the browser pieces that jsdom does not have: object URLs, image decoding,
// the canvas 2d context, canvas.toBlob and the download link click. Nothing here is shipped.

export interface ExportFakes {
  readonly createdUrls: string[];
  readonly revokedUrls: string[];
  readonly downloads: { readonly href: string; readonly name: string }[];
  readonly restore: () => void;
}

export interface FakeOptions {
  readonly imageFails?: boolean;
  readonly noContext?: boolean;
}

export function installExportFakes(options: FakeOptions = {}): ExportFakes {
  const createdUrls: string[] = [];
  const revokedUrls: string[] = [];
  const downloads: { href: string; name: string }[] = [];
  let counter = 0;

  vi.stubGlobal('URL', {
    createObjectURL: (): string => {
      counter += 1;
      const url = `blob:fake-${String(counter)}`;
      createdUrls.push(url);
      return url;
    },
    revokeObjectURL: (url: string): void => {
      revokedUrls.push(url);
    },
  });

  class FakeImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(value: string) {
      void value;
      queueMicrotask(() => {
        if (options.imageFails === true) this.onerror?.();
        else this.onload?.();
      });
    }
  }
  vi.stubGlobal('Image', FakeImage);

  const getContext = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockImplementation(() =>
      options.noContext === true ? null : ({ drawImage: vi.fn() } as unknown as never),
    );
  const toBlob = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => {
    callback(new Blob(['png'], { type: 'image/png' }));
  });
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    downloads.push({ href: this.href, name: this.download });
  });

  return {
    createdUrls,
    revokedUrls,
    downloads,
    restore: () => {
      getContext.mockRestore();
      toBlob.mockRestore();
      click.mockRestore();
      vi.unstubAllGlobals();
    },
  };
}
