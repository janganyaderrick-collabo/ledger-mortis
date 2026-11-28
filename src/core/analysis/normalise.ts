import { asciiLowerCode, isWhitespaceCode } from '../model/chars';

// Trims the text and replaces every whitespace run with one space. Case is kept.
export function collapseWhitespace(description: string): string {
  let result = '';
  let pendingSpace = false;
  for (let i = 0; i < description.length; i += 1) {
    const code = description.charCodeAt(i);
    if (isWhitespaceCode(code)) {
      pendingSpace = result.length > 0;
    } else {
      if (pendingSpace) {
        result += ' ';
        pendingSpace = false;
      }
      result += description.charAt(i);
    }
  }
  return result;
}

// Trim, collapse whitespace runs to one space, lowercase ASCII letters only.
export function normaliseDescription(description: string): string {
  const collapsed = collapseWhitespace(description);
  let result = '';
  for (let i = 0; i < collapsed.length; i += 1) {
    result += String.fromCharCode(asciiLowerCode(collapsed.charCodeAt(i)));
  }
  return result;
}
