import { render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Stage, { hasWebGL2, resetWebGLProbe } from './Stage.svelte';
import type { StageProps } from './types';

vi.hoisted(() => {
  if (typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (media: string) => ({
        matches: false, media, onchange: null,
        addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
        dispatchEvent: () => false,
      }),
    });
  }
});

const props = (extra: Partial<StageProps> = {}): StageProps => ({
  look: { skin: 'cafe', decor: [], secondBlender: false },
  sim: null,
  ingredients: [],
  quality: 'high',
  reducedMotion: false,
  interactive: false,
  shopDocked: false,
  ...extra,
});

beforeEach(() => resetWebGLProbe());
afterEach(() => vi.restoreAllMocks());

describe('WebGL2 probe', () => {
  it('asks once per page, on a 1×1 canvas, and releases that context at once', () => {
    const loseContext = vi.fn();
    const getExtension = vi.fn(() => ({ loseContext }));
    const sizes: number[][] = [];
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
      sizes.push([this.width, this.height]);
      return { getExtension } as unknown as WebGL2RenderingContext;
    });
    expect(hasWebGL2()).toBe(true);
    expect(hasWebGL2()).toBe(true);
    expect(getContext).toHaveBeenCalledTimes(1);
    expect(getContext).toHaveBeenCalledWith('webgl2');
    expect(sizes).toEqual([[1, 1]]);
    expect(getExtension).toHaveBeenCalledWith('WEBGL_lose_context');
    expect(loseContext).toHaveBeenCalledTimes(1);
  });

  it('remembers a browser without WebGL2 as well, and survives a throwing getContext', () => {
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    expect(hasWebGL2()).toBe(false);
    expect(hasWebGL2()).toBe(false);
    expect(getContext).toHaveBeenCalledTimes(1);
    resetWebGLProbe();
    getContext.mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(hasWebGL2()).toBe(false);
  });
});

describe('Stage without WebGL2', () => {
  it('shows the Thai fallback instead of a canvas and calls onNoWebGL exactly once', async () => {
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const onNoWebGL = vi.fn();
    const { rerender } = render(Stage, { props: props({ onNoWebGL }) });
    expect(getContext).toHaveBeenCalledWith('webgl2');
    expect(screen.getByTestId('stage')).toBeInTheDocument();
    expect(screen.getByText('เบราว์เซอร์นี้แสดงภาพ 3 มิติไม่ได้')).toHaveClass('no-webgl');
    expect(document.querySelector('canvas')).toBeNull();
    expect(onNoWebGL).toHaveBeenCalledTimes(1);
    await rerender(props({ onNoWebGL, quality: 'low' }));
    expect(onNoWebGL).toHaveBeenCalledTimes(1);
  });

  it('a second Stage on the same page does not probe again', () => {
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const onNoWebGL = vi.fn();
    render(Stage, { props: props({ onNoWebGL }) });
    render(Stage, { props: props({ onNoWebGL }) });
    expect(getContext).toHaveBeenCalledTimes(1);
    expect(onNoWebGL).toHaveBeenCalledTimes(2);
  });
});
