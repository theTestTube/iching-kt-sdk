import { describe, it, expect } from 'vitest';
import { hexagrams } from '../index';

// Child-suitable bar (theTestTube/iching-kt#944): the project's own renderings
// add no romance or seduction framing, and no verdict aimed at the reader, that
// the Chinese does not carry.
describe('project renderings meet the child-suitable bar (iching-kt#944)', () => {
  const shipped = (source: 'es-zhouyi' | 'zh-zhouyi') =>
    Object.values(hexagrams).map((h) => JSON.stringify(h.translations[source])).join('\n');

  it.each([/seductor/i, /\btentaci[oó]n/i, /cortejo/i, /Te unes a quienes/, /atacarte/])(
    'es-zhouyi contains no %s',
    (pattern) => {
      expect(shipped('es-zhouyi')).not.toMatch(pattern);
    },
  );

  it.each([/誘惑/, /求婚，相互作用/])('zh glosses contain no %s', (pattern) => {
    expect(shipped('zh-zhouyi')).not.toMatch(pattern);
  });
});
