import { getContext, setContext } from 'svelte';

export interface SceneCtx {
  readonly clock: { t: number };
  hover(key: string, on: boolean): void;
}

const KEY = Symbol('pun-puan-scene');
export const provideScene = (ctx: SceneCtx): SceneCtx => setContext(KEY, ctx);
export const useScene = (): SceneCtx => getContext<SceneCtx>(KEY);
