import { getContext, setContext } from 'svelte';
import {
  AdditiveBlending, DoubleSide, FrontSide, MeshBasicMaterial, MeshLambertMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, NormalBlending, type BufferGeometry, type Material,
} from 'three';
import type { Quality } from './types';

export interface MatSpec {
  color?: string;
  rough?: number;
  metal?: number;
  emissive?: string;
  glow?: number;
  flat?: boolean;
  vc?: boolean;
  opacity?: number;
  double?: boolean;
  fog?: boolean;
}

export interface UnlitSpec {
  color?: string;
  opacity?: number;
  additive?: boolean;
  vc?: boolean;
  tone?: boolean;
  fog?: boolean;
  double?: boolean;
}

export type LitMaterial = MeshStandardMaterial | MeshLambertMaterial;

export class Kit {
  readonly high: boolean;
  private readonly mats = new Map<string, Material>();
  private readonly geos = new Map<string, BufferGeometry>();
  private readonly owned = new Set<{ dispose(): void }>();

  constructor(readonly quality: Quality) {
    this.high = quality === 'high';
  }

  mat(spec: MatSpec): Material {
    const key = `lit${JSON.stringify(spec)}`;
    let m = this.mats.get(key);
    if (!m) {
      m = this.makeLit(spec);
      this.mats.set(key, m);
    }
    return m;
  }

  unlit(spec: UnlitSpec): MeshBasicMaterial {
    const key = `unlit${JSON.stringify(spec)}`;
    let m = this.mats.get(key) as MeshBasicMaterial | undefined;
    if (!m) {
      m = this.makeUnlit(spec);
      this.mats.set(key, m);
    }
    return m;
  }

  ownLit(spec: MatSpec): LitMaterial {
    return this.keep(this.makeLit(spec));
  }

  ownUnlit(spec: UnlitSpec): MeshBasicMaterial {
    return this.keep(this.makeUnlit(spec));
  }

  glass(): Material {
    let m = this.mats.get('glass');
    if (!m) {
      m = this.high
        ? new MeshPhysicalMaterial({
          color: '#f4fbff', transmission: 1, thickness: 0.04, roughness: 0, ior: 1.3,
          metalness: 0, specularIntensity: 1, clearcoat: 0.5, clearcoatRoughness: 0.08, side: DoubleSide,
          flatShading: true,
        })
        : new MeshLambertMaterial({ color: '#eaf6ff', transparent: true, opacity: 0.35, depthWrite: false, side: DoubleSide });
      this.mats.set('glass', m);
    }
    return m;
  }

  geo<T extends BufferGeometry>(key: string, make: () => T): T {
    let g = this.geos.get(key) as T | undefined;
    if (!g) {
      g = make();
      this.geos.set(key, g);
    }
    return g;
  }

  keep<T extends { dispose(): void }>(x: T): T {
    this.owned.add(x);
    return x;
  }

  release(x: { dispose(): void } | null | undefined): void {
    if (!x || !this.owned.delete(x)) return;
    x.dispose();
  }

  dispose(): void {
    for (const m of this.mats.values()) m.dispose();
    for (const g of this.geos.values()) g.dispose();
    for (const x of this.owned) x.dispose();
    this.mats.clear();
    this.geos.clear();
    this.owned.clear();
  }

  private makeLit(s: MatSpec): LitMaterial {
    const common = {
      color: s.color ?? '#ffffff',
      emissive: s.emissive ?? '#000000',
      emissiveIntensity: s.glow ?? (s.emissive ? 1 : 0),
      flatShading: s.flat ?? false,
      vertexColors: s.vc ?? false,
      transparent: s.opacity !== undefined && s.opacity < 1,
      opacity: s.opacity ?? 1,
      side: s.double ? DoubleSide : FrontSide,
      fog: s.fog ?? true,
    };
    return this.high
      ? new MeshStandardMaterial({ ...common, roughness: s.rough ?? 0.72, metalness: s.metal ?? 0 })
      : new MeshLambertMaterial(common);
  }

  private makeUnlit(s: UnlitSpec): MeshBasicMaterial {
    const transparent = s.additive === true || (s.opacity !== undefined && s.opacity < 1);
    return new MeshBasicMaterial({
      color: s.color ?? '#ffffff',
      transparent,
      opacity: s.opacity ?? 1,
      blending: s.additive ? AdditiveBlending : NormalBlending,
      depthWrite: !transparent,
      vertexColors: s.vc ?? false,
      toneMapped: s.tone ?? false,
      fog: s.fog ?? false,
      side: s.double ? DoubleSide : FrontSide,
    });
  }
}

const KEY = Symbol('pun-puan-kit');
export const provideKit = (kit: Kit): Kit => setContext(KEY, kit);
export const useKit = (): Kit => getContext<Kit>(KEY);
