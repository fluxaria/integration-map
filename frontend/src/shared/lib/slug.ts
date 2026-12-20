/**
 * Turns free text into the kebab-case id the API accepts
 * (^[a-z0-9][a-z0-9-]*$): accents stripped, anything else collapsed into a
 * single hyphen, no leading or trailing hyphens.
 */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const KEBAB_ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
