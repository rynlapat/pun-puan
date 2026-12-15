import type { SkinId } from '@pun-puan/shared';

export interface SkinStyle { wall: string; floor: string; counter: string; accent: string; light: string; fog: string }

export const SKIN_STYLES: Record<SkinId, SkinStyle> = {
  cafe: { wall: '#fde6c4', floor: '#d9744d', counter: '#5fcfa6', accent: '#ff5d73', light: '#ffe1ad', fog: '#fbe0cb' },
  beach: { wall: '#cdeeea', floor: '#efd39e', counter: '#d4a457', accent: '#ff7a5c', light: '#fff3d6', fog: '#e2f5f1' },
  japan: { wall: '#f4e8d2', floor: '#cfa676', counter: '#e2c393', accent: '#d23a3a', light: '#ffdfb0', fog: '#f0e2cc' },
  neon: { wall: '#2a2147', floor: '#120e1d', counter: '#2a2347', accent: '#ff3cac', light: '#a99cff', fog: '#150f28' },
};

export interface SkinScene {
  wall2: string;
  trim: string;
  floor2: string;
  grout: string;
  counterTop: string;
  counterTrim: string;
  bin: string;
  door: string;
  accent2: string;
  sky: string;
  ground: string;
  fill: string;
  outsideTop: string;
  outsideBottom: string;
  outsideGround: string;
  keyIntensity: number;
  fillIntensity: number;
  hemiIntensity: number;
  exposure: number;
  toneMapping: 'neutral' | 'aces';
  glossyFloor: boolean;
}

export const SKIN_SCENE: Record<SkinId, SkinScene> = {
  cafe: {
    wall2: '#93dcc0', trim: '#fffaf1', floor2: '#e89a74', grout: '#c86642',
    counterTop: '#fff3e2', counterTrim: '#45b58d', bin: '#eec995', door: '#ff8fa3', accent2: '#ffb627',
    sky: '#fff2dc', ground: '#e0957a', fill: '#cfe0ff',
    outsideTop: '#8fd0f2', outsideBottom: '#fff0d4', outsideGround: '#b7d98b',
    keyIntensity: 3.2, fillIntensity: 0.45, hemiIntensity: 0.85, exposure: 1, toneMapping: 'neutral', glossyFloor: false,
  },
  beach: {
    wall2: '#a5ded8', trim: '#ffffff', floor2: '#e5c48a', grout: '#d9b77c',
    counterTop: '#eed6a8', counterTrim: '#b9893f', bin: '#b9824a', door: '#4fc6d8', accent2: '#1ec8c4',
    sky: '#e4f7ff', ground: '#eccf99', fill: '#c4e9ff',
    outsideTop: '#6fcdf5', outsideBottom: '#e6f8ff', outsideGround: '#f3dca8',
    keyIntensity: 3.4, fillIntensity: 0.5, hemiIntensity: 0.9, exposure: 1, toneMapping: 'neutral', glossyFloor: false,
  },
  japan: {
    wall2: '#dcc095', trim: '#9b6b40', floor2: '#c2966a', grout: '#a87a50',
    counterTop: '#efdab3', counterTrim: '#b88b5a', bin: '#5b2a22', door: '#28406b', accent2: '#28406b',
    sky: '#fff0d6', ground: '#c99f70', fill: '#d4e2ff',
    outsideTop: '#b9e0f0', outsideBottom: '#f6f0e2', outsideGround: '#a9c98a',
    keyIntensity: 3.0, fillIntensity: 0.4, hemiIntensity: 0.85, exposure: 1, toneMapping: 'neutral', glossyFloor: false,
  },
  neon: {
    wall2: '#1d1734', trim: '#3a2f63', floor2: '#1a1528', grout: '#0b0912',
    counterTop: '#1c1731', counterTrim: '#3a2f63', bin: '#4a3d8c', door: '#3a2f63', accent2: '#2de2e6',
    sky: '#6a55c8', ground: '#120e1d', fill: '#4fd8ff',
    outsideTop: '#0e0a26', outsideBottom: '#4a2272', outsideGround: '#191230',
    keyIntensity: 1.6, fillIntensity: 0.8, hemiIntensity: 1.0, exposure: 1.35, toneMapping: 'aces', glossyFloor: true,
  },
};
