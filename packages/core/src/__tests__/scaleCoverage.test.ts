/**
 * Scale coverage (#951): every SDK file that builds a `StyleSheet` goes through the screen
 * scale, except the closed exemption list below, each entry with its reason.
 *
 * A style file added without the scale fails here. So does an exemption that no longer
 * matches the source (a stale entry, or a marker nobody lists).
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const PACKAGES = join(__dirname, '..', '..', '..');

/** Any of these in a style file counts as going through the scale. */
const SCALE_REFERENCE = /\b(useScaledStyles|scaleStyles|scaleValue|useScreenScale)\b/;
const STYLE_FILE = /\bStyleSheet\.create\(/;
const MARKER = /scale-exempt:\s*([a-z-]+)/g;

/** A whole file left unscaled, counted as board geometry. */
const FILE_EXEMPTIONS: Record<string, string> = {
  'square/src/cards/LoShuCardView.tsx': 'square cell glyphs: a miniature board at a fixed footprint',
  'square/src/cards/HeTuCardView.tsx': 'square cell glyphs: a miniature board at a fixed footprint',
  'square/src/cards/BranchesCircleCardView.tsx': 'square cell glyphs: a miniature board at a fixed footprint',
  'square/src/cards/HexagramMatrixCardView.tsx': 'square cell glyphs: a miniature board at a fixed footprint',
};

/**
 * A part of a file left unscaled, marked in the source with `scale-exempt: <id>`. The rest
 * of the file goes through the scale.
 */
const INLINE_EXEMPTIONS: Record<string, { files: string[]; reason: string }> = {
  'compass-rose': {
    files: ['compass/src/views/CompassView.tsx', 'compass/src/views/CompassCardView.tsx'],
    reason: 'the compass rose is board geometry, drawn from its own footprint or the measured container',
  },
  'hours-row-glyph': {
    files: ['hours/src/HoursCardView.tsx'],
    reason: 'the in-row hexagram glyph is sized to its row, not to the text scale',
  },
  'moon-row-glyph': {
    files: ['moon/src/MoonCardView.tsx'],
    reason: 'the in-row phase emoji is sized to its row, not to the text scale',
  },
  'square-cell-glyph': {
    files: [
      'square/src/views/LoShuView.tsx',
      'square/src/views/HeTuView.tsx',
      'square/src/views/BranchesCircleView.tsx',
      'square/src/views/HexagramMatrixView.tsx',
    ],
    reason: 'the cells and their glyphs come from the width-fit geometry (#903); the title, legend and padding scale',
  },
  badge: {
    files: ['elements/src/ElementsCardView.tsx', 'yinyang/src/YinYangCardView.tsx'],
    reason: 'the 52 dp badge and its glyph keep one fixed size together',
  },
};

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name === '__tests__') continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) sourceFiles(full, out);
    else if (/\.tsx?$/.test(name) && !/\.(test|spec)\./.test(name)) out.push(full);
  }
  return out;
}

const files = new Map<string, string>();
for (const pkg of readdirSync(PACKAGES)) {
  const src = join(PACKAGES, pkg, 'src');
  try {
    if (!statSync(src).isDirectory()) continue;
  } catch {
    continue;
  }
  for (const file of sourceFiles(src)) {
    files.set(relative(PACKAGES, file).split(sep).join('/'), readFileSync(file, 'utf8'));
  }
}
const styleFiles = [...files].filter(([, text]) => STYLE_FILE.test(text));

describe('screen scale coverage', () => {
  it('finds the style files', () => {
    expect(styleFiles.length).toBeGreaterThan(20);
  });

  it('routes every style file through the scale or lists it as exempt', () => {
    const unscaled = styleFiles
      .filter(([file, text]) => !SCALE_REFERENCE.test(text) && !(file in FILE_EXEMPTIONS))
      .map(([file]) => file);
    expect(unscaled).toEqual([]);
  });

  it('lists only whole-file exemptions that are still style files without the scale', () => {
    for (const file of Object.keys(FILE_EXEMPTIONS)) {
      const text = files.get(file);
      expect(text, `${file} is gone`).toBeDefined();
      expect(STYLE_FILE.test(text!), `${file} has no StyleSheet`).toBe(true);
      expect(SCALE_REFERENCE.test(text!), `${file} uses the scale: drop its exemption`).toBe(false);
    }
  });

  it('keeps every inline exemption marked in its file, and every marker listed', () => {
    const marked = new Map<string, string[]>();
    for (const [file, text] of files) {
      for (const match of text.matchAll(MARKER)) {
        marked.set(match[1], [...(marked.get(match[1]) ?? []), file]);
      }
    }
    expect([...marked.keys()].sort()).toEqual(Object.keys(INLINE_EXEMPTIONS).sort());
    for (const [id, { files: listed }] of Object.entries(INLINE_EXEMPTIONS)) {
      expect((marked.get(id) ?? []).sort(), id).toEqual([...listed].sort());
    }
  });

  it('gives every exemption a reason', () => {
    for (const reason of Object.values(FILE_EXEMPTIONS)) expect(reason.length).toBeGreaterThan(10);
    for (const { reason } of Object.values(INLINE_EXEMPTIONS)) expect(reason.length).toBeGreaterThan(10);
  });
});
