// U+2014 is forbidden in website copy, including encoded forms.
const dash = String.fromCodePoint(0x2014);
const entity = '&(?:amp;)*(?:mdash;|#0*8212(?:;|(?![0-9]))|#[xX]0*2014(?:;|(?![0-9a-fA-F])))';
const prosePattern = () => new RegExp(dash + '|' + entity, 'g');
const encodedEscape = String.raw`\\(?:u2014|u\{0*2014\}|0*2014(?![0-9a-fA-F]))`;
export const forbiddenPattern = () => new RegExp(prosePattern().source + '|' + encodedEscape, 'g');

export function hasForbiddenDash(value) {
  return forbiddenPattern().test(value);
}

// Notion is plain text. A spaced hyphen is a deterministic fallback for imported
// punctuation; editors should prefer a sentence break, comma or colon where appropriate.
export function normalizeEditorialText(value) {
  return value.replace(new RegExp('[ \\t]*(?:' + prosePattern().source + ')[ \\t]*', 'g'), ' - ');
}

export function assertEditorialText(value, context) {
  if (hasForbiddenDash(value)) {
    throw Error(context + ' contains U+2014 or an encoded equivalent. Revise it before export.');
  }
}
