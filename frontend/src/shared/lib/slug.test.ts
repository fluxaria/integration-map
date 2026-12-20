import { describe, expect, it } from 'vitest';
import { KEBAB_ID_PATTERN, slugify } from './slug';

describe('slugify', () => {
  it.each([
    ['SAP S/4HANA', 'sap-s-4hana'],
    ['María López', 'maria-lopez'],
    ['  Informatica Cloud (IICS) ', 'informatica-cloud-iics'],
    ['--already-kebab--', 'already-kebab'],
    ['', ''],
  ])('turns %j into %j', (input, expected) => {
    expect(slugify(input)).toBe(expected);
  });

  it('always produces something the API accepts, or an empty string', () => {
    for (const text of ['Ñandú 2', 'a', '🙂 emoji', 'UPPER']) {
      const slug = slugify(text);
      expect(slug === '' || KEBAB_ID_PATTERN.test(slug)).toBe(true);
    }
  });
});
