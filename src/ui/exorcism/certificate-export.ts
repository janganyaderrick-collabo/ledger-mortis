import { CERTIFICATE_HEIGHT, CERTIFICATE_WIDTH } from '../../core/analysis/certificate-text';

export const CERTIFICATE_FILE_NAME = 'death-certificate.png';

// Req 14.2, 14.11, 14.12, 14.13: the thin browser layer. SVG text -> Blob -> blob: URL -> Image ->
// canvas -> PNG Blob -> download link. No network, no storage. Rejects when the image or the
// canvas is not available, so the caller can show the error.
function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      resolve(image);
    };
    image.onerror = () => {
      reject(new Error('The certificate image did not load.'));
    };
    image.src = url;
  });
}

function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob === null) reject(new Error('The canvas gave no PNG.'));
      else resolve(blob);
    }, 'image/png');
  });
}

export async function downloadCertificatePng(svgText: string): Promise<void> {
  const svgUrl = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const image = await loadImage(svgUrl);
    const canvas = document.createElement('canvas');
    canvas.width = CERTIFICATE_WIDTH;
    canvas.height = CERTIFICATE_HEIGHT;
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('The canvas has no 2d context.');
    context.drawImage(image, 0, 0, CERTIFICATE_WIDTH, CERTIFICATE_HEIGHT);
    const png = await canvasToPng(canvas);
    const pngUrl = URL.createObjectURL(png);
    try {
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = CERTIFICATE_FILE_NAME;
      link.click();
    } finally {
      URL.revokeObjectURL(pngUrl);
    }
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}
