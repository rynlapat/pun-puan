import type { DecorId, IngredientId, SimState, SkinId } from '@pun-puan/shared';
export interface SceneLook { skin: SkinId; decor: readonly DecorId[]; secondBlender: boolean }
export type Quality = 'high' | 'low';
export interface RenderInfo { calls: number; triangles: number }
export interface StageProps {
  look: SceneLook;
  sim: SimState | null;
  ingredients: readonly IngredientId[];
  quality: Quality;
  reducedMotion: boolean;
  interactive: boolean;
  shopDocked: boolean;
  onIngredient?: (id: IngredientId) => void;
  onBlender?: (index: number) => void;
  onServe?: (customerId: number) => void;
  onRenderInfo?: (info: RenderInfo) => void;
  onNoWebGL?: () => void;
}
