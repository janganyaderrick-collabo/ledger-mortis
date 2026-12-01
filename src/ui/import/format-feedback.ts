import { detectFormat } from '../../core/index';

// Req 9.4, 9.5: format feedback only for text that is not only whitespace.
export function formatFeedback(text: string): string | null {
  if (text.trim().length === 0) return null;
  switch (detectFormat(text)) {
    case 'csv':
      return 'Detected format: CSV';
    case 'mobile-money-sms':
      return 'Detected format: Mobile-money SMS';
    case 'unknown':
      return 'Format not recognised';
  }
}
