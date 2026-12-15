import type { Profile } from '@pun-puan/shared';
import type { SceneLook } from '../scene/types';

const DEFAULT_LOOK: SceneLook = { skin: 'cafe', decor: [], secondBlender: false };

export function lookOf(profile: Profile | null, preview: SceneLook | null): SceneLook {
  if (preview) return preview;
  if (!profile) return DEFAULT_LOOK;
  return {
    skin: profile.equippedSkin,
    decor: profile.equippedDecor,
    secondBlender: profile.owned.includes('equip:second_blender'),
  };
}
