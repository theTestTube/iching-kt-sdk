import { renderHook } from '@testing-library/react';
import { useScaledStyles } from '../scale';

const styles = { box: { width: 100, padding: 8, flex: 1, borderWidth: 1 } };

describe('useScaledStyles', () => {
  it('returns the module styles themselves at scale 1', () => {
    const { result } = renderHook(() => useScaledStyles(styles, 1));
    expect(result.current).toBe(styles);
  });

  it('scales lengths, leaves unit-less values and thin borders, and is stable per scale', () => {
    const { result, rerender } = renderHook(() => useScaledStyles(styles, 1.25));
    expect(result.current.box).toEqual({ width: 125, padding: 10, flex: 1, borderWidth: 1 });
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});
