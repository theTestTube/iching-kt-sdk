import { describe, it, expect } from 'vitest';
import { translations } from '../data';

// Child-suitable bar (theTestTube/iching-kt#944): the double-hour cards make no
// detox claim, carry no romance framing and present activities as tradition.
describe('hours copy meets the child-suitable bar (iching-kt#944)', () => {
  const text = JSON.stringify(translations);

  it.each([/detox/i, /desintox/i, /排毒/])('makes no %s claim', (pattern) => {
    expect(text).not.toMatch(pattern);
  });

  it.each([/intimacy/i, /intimidad/i, /親密/])('carries no %s', (pattern) => {
    expect(text).not.toMatch(pattern);
  });

  it('labels the activities as traditional', () => {
    expect([translations.en.labels.activity, translations.es.labels.activity, translations.zh.labels.activity]).toEqual(
      ['Traditional Activity', 'Actividad Tradicional', '傳統宜事'],
    );
  });
});
