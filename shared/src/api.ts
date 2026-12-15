import type { DecorId, ItemId, SkinId } from './catalogue';
export type ErrorCode =
  | 'bad_request' | 'bad_name' | 'bad_flag' | 'unauthorized' | 'not_found' | 'level_locked'
  | 'unknown_item' | 'already_owned' | 'not_owned' | 'requirement_missing' | 'not_enough_coins'
  | 'not_equippable' | 'too_large' | 'internal';
export const ERROR_TH: Record<ErrorCode, string> = {
  bad_request: 'ข้อมูลที่ส่งมาไม่ถูกต้อง',
  bad_name: 'ชื่อต้องมี 1–16 ตัวอักษร',
  bad_flag: 'กรุณาเลือกประเทศจากรายการ',
  unauthorized: 'ไม่พบผู้เล่น กรุณาเริ่มใหม่',
  not_found: 'ไม่พบสิ่งที่ขอ',
  level_locked: 'ด่านนี้ยังล็อกอยู่',
  unknown_item: 'ไม่มีสินค้านี้ในร้าน',
  already_owned: 'คุณมีของชิ้นนี้แล้ว',
  not_owned: 'คุณยังไม่มีของชิ้นนี้',
  requirement_missing: 'ยังไม่ผ่านเงื่อนไขของสินค้านี้',
  not_enough_coins: 'เหรียญไม่พอ',
  not_equippable: 'ของชิ้นนี้ใช้หรือเก็บแบบนี้ไม่ได้',
  too_large: 'ข้อมูลใหญ่เกินไป',
  internal: 'เซิร์ฟเวอร์ขัดข้อง ลองใหม่อีกครั้ง',
};
export const isErrorCode = (s: unknown): s is ErrorCode => typeof s === 'string' && s in ERROR_TH;
export interface ApiError { error: ErrorCode; message: string }

export interface Profile {
  playerId: string; name: string; flag: string;
  coins: number; shopPoints: number;
  highestCleared: number;
  stars: number[];
  owned: ItemId[];
  equippedSkin: SkinId;
  equippedDecor: DecorId[];
}
export interface NewPlayerReq { name: string; flag: string }
export interface NewPlayerRes { playerId: string; token: string; profile: Profile }
export interface UpdateMeReq { name?: string; flag?: string }
export interface ProfileRes { profile: Profile }
export interface RunReq { levelId: number; coins: number; served: number; wrong: number; timedOut: number }
export interface RunRes {
  acceptedCoins: number; capped: boolean;
  stars: 0 | 1 | 2 | 3; passed: boolean; bestStars: 0 | 1 | 2 | 3;
  newlyUnlocked: number | null; profile: Profile;
}
export interface BuyReq { itemId: string }
export interface EquipReq { itemId: string; equipped: boolean }
export interface LeaderRow { rank: number; name: string; flag: string; shopPoints: number; you: boolean }
export interface LeaderboardRes { rows: LeaderRow[]; me: LeaderRow | null }
