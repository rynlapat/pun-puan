export type IngredientId =
  | 'banana' | 'strawberry' | 'mango' | 'milk' | 'ice'
  | 'blueberry' | 'watermelon' | 'pineapple' | 'kiwi' | 'coconut'
  | 'yogurt' | 'avocado' | 'dragonfruit' | 'passionfruit' | 'honey';
export type RankId = 'student' | 'regular' | 'office' | 'premium' | 'vip' | 'celebrity';
export type SkinId = 'cafe' | 'beach' | 'japan' | 'neon';
export type DecorId = 'plant' | 'balloons' | 'menu_board' | 'lamp' | 'fruit_shelf' | 'neon_sign' | 'lucky_cat' | 'aquarium';
export type EquipmentId = 'blender_speed_1' | 'blender_speed_2' | 'second_blender' | 'bell_1' | 'bell_2';
export type ItemId = `ing:${IngredientId}` | `skin:${SkinId}` | `decor:${DecorId}` | `equip:${EquipmentId}`;
export type ItemKind = 'ingredient' | 'equipment' | 'decor' | 'skin';

export interface Ingredient { id: IngredientId; nameTh: string; color: string; value: number; starter: boolean }
export const INGREDIENTS: readonly Ingredient[] = [
  { id: 'banana',       nameTh: 'กล้วย',          color: '#F4D35E', value: 4, starter: true },
  { id: 'strawberry',   nameTh: 'สตรอว์เบอร์รี่', color: '#E63946', value: 5, starter: true },
  { id: 'mango',        nameTh: 'มะม่วง',         color: '#F8A13F', value: 5, starter: true },
  { id: 'milk',         nameTh: 'นม',             color: '#F8F4EC', value: 3, starter: true },
  { id: 'ice',          nameTh: 'น้ำแข็ง',        color: '#CDEBFF', value: 2, starter: true },
  { id: 'blueberry',    nameTh: 'บลูเบอร์รี่',    color: '#4C5FD5', value: 7, starter: false },
  { id: 'watermelon',   nameTh: 'แตงโม',          color: '#F25C6E', value: 6, starter: false },
  { id: 'pineapple',    nameTh: 'สับปะรด',        color: '#FFD23F', value: 6, starter: false },
  { id: 'kiwi',         nameTh: 'กีวี',           color: '#8DBF3F', value: 7, starter: false },
  { id: 'coconut',      nameTh: 'มะพร้าว',        color: '#EADBC8', value: 8, starter: false },
  { id: 'yogurt',       nameTh: 'โยเกิร์ต',       color: '#FFF4F8', value: 6, starter: false },
  { id: 'avocado',      nameTh: 'อะโวคาโด',       color: '#7FB045', value: 9, starter: false },
  { id: 'dragonfruit',  nameTh: 'แก้วมังกร',      color: '#E0377F', value: 9, starter: false },
  { id: 'passionfruit', nameTh: 'เสาวรส',         color: '#7E4BC6', value: 8, starter: false },
  { id: 'honey',        nameTh: 'น้ำผึ้ง',        color: '#E8A317', value: 7, starter: false },
];

export interface Rank { id: RankId; nameTh: string; patienceSec: number; payMult: number }
export const RANKS: readonly Rank[] = [
  { id: 'student',   nameTh: 'นักเรียน',       patienceSec: 35, payMult: 0.8 },
  { id: 'regular',   nameTh: 'ธรรมดา',         patienceSec: 30, payMult: 1 },
  { id: 'office',    nameTh: 'พนักงานออฟฟิศ',  patienceSec: 22, payMult: 1.3 },
  { id: 'premium',   nameTh: 'พรีเมียม',       patienceSec: 16, payMult: 1.6 },
  { id: 'vip',       nameTh: 'วีไอพี',         patienceSec: 12, payMult: 2.2 },
  { id: 'celebrity', nameTh: 'คนดัง',          patienceSec: 9,  payMult: 3 },
];

export type Weights6 = readonly [number, number, number, number, number, number];
export interface LevelDef {
  id: number; durationSec: number; spawnMinSec: number; spawnMaxSec: number;
  maxCustomers: 2 | 3 | 4; itemsMin: 2 | 3 | 4; itemsMax: 2 | 3 | 4;
  rankWeights: Weights6;
  targets: readonly [number, number, number];
}
const lv = (id: number, durationSec: number, spawnMinSec: number, spawnMaxSec: number, maxCustomers: 2 | 3 | 4,
  itemsMin: 2 | 3 | 4, itemsMax: 2 | 3 | 4, rankWeights: Weights6, targets: readonly [number, number, number]): LevelDef =>
  ({ id, durationSec, spawnMinSec, spawnMaxSec, maxCustomers, itemsMin, itemsMax, rankWeights, targets });
export const LEVELS: readonly LevelDef[] = [
  lv(1,  120, 9, 12, 2, 2, 2, [50, 50, 0, 0, 0, 0],   [45, 65, 85]),
  lv(2,  120, 8, 11, 2, 2, 3, [40, 50, 10, 0, 0, 0],  [60, 90, 120]),
  lv(3,  120, 8, 10, 3, 2, 3, [30, 50, 20, 0, 0, 0],  [70, 105, 140]),
  lv(4,  120, 7, 10, 3, 2, 3, [25, 45, 25, 5, 0, 0],  [80, 115, 155]),
  lv(5,  120, 7, 9,  3, 2, 3, [20, 40, 30, 10, 0, 0], [80, 125, 165]),
  lv(6,  150, 6, 9,  3, 2, 4, [15, 35, 35, 15, 0, 0], [140, 205, 275]),
  lv(7,  150, 6, 8,  3, 2, 4, [10, 30, 35, 20, 5, 0], [165, 245, 330]),
  lv(8,  150, 6, 8,  4, 2, 4, [10, 25, 35, 22, 8, 0], [170, 255, 340]),
  lv(9,  150, 5, 8,  4, 2, 4, [5, 25, 35, 25, 9, 1],  [185, 280, 375]),
  lv(10, 150, 5, 7,  4, 3, 4, [5, 20, 30, 30, 13, 2], [250, 380, 505]),
  lv(11, 180, 5, 7,  4, 3, 4, [5, 15, 30, 30, 17, 3], [315, 475, 630]),
  lv(12, 180, 4, 7,  4, 3, 4, [0, 15, 25, 35, 21, 4], [370, 555, 740]),
  lv(13, 180, 4, 6,  4, 3, 4, [0, 10, 25, 35, 25, 5], [420, 630, 840]),
  lv(14, 180, 4, 6,  4, 3, 4, [0, 10, 20, 35, 30, 5], [430, 645, 860]),
  lv(15, 180, 4, 5,  4, 3, 4, [0, 5, 20, 35, 34, 6],  [495, 745, 995]),
];
export const MAX_LEVEL = 15;

export interface ShopItem {
  id: ItemId; kind: ItemKind; nameTh: string; descTh: string;
  price: number; points: number;
  requiresCleared: number;
  requiresItem: ItemId | null;
}
const si = (id: ItemId, kind: ItemKind, nameTh: string, descTh: string, price: number, points: number,
  requiresCleared = 0, requiresItem: ItemId | null = null): ShopItem =>
  ({ id, kind, nameTh, descTh, price, points, requiresCleared, requiresItem });
export const SHOP_ITEMS: readonly ShopItem[] = [
  si('ing:blueberry',    'ingredient', 'บลูเบอร์รี่', 'มูลค่า 7 ต่อชิ้น ลูกค้าจะเริ่มสั่งหลังปลดล็อก', 150, 150, 1),
  si('ing:watermelon',   'ingredient', 'แตงโม',       'มูลค่า 6 ต่อชิ้น ลูกค้าจะเริ่มสั่งหลังปลดล็อก', 200, 200, 2),
  si('ing:pineapple',    'ingredient', 'สับปะรด',     'มูลค่า 6 ต่อชิ้น ลูกค้าจะเริ่มสั่งหลังปลดล็อก', 250, 250, 3),
  si('ing:kiwi',         'ingredient', 'กีวี',        'มูลค่า 7 ต่อชิ้น ลูกค้าจะเริ่มสั่งหลังปลดล็อก', 300, 300, 4),
  si('ing:coconut',      'ingredient', 'มะพร้าว',     'มูลค่า 8 ต่อชิ้น ลูกค้าจะเริ่มสั่งหลังปลดล็อก', 400, 400, 5),
  si('ing:yogurt',       'ingredient', 'โยเกิร์ต',    'มูลค่า 6 ต่อชิ้น ลูกค้าจะเริ่มสั่งหลังปลดล็อก', 450, 450, 6),
  si('ing:avocado',      'ingredient', 'อะโวคาโด',    'มูลค่า 9 ต่อชิ้น ลูกค้าจะเริ่มสั่งหลังปลดล็อก', 600, 600, 7),
  si('ing:dragonfruit',  'ingredient', 'แก้วมังกร',   'มูลค่า 9 ต่อชิ้น ลูกค้าจะเริ่มสั่งหลังปลดล็อก', 700, 700, 8),
  si('ing:passionfruit', 'ingredient', 'เสาวรส',      'มูลค่า 8 ต่อชิ้น ลูกค้าจะเริ่มสั่งหลังปลดล็อก', 800, 800, 9),
  si('ing:honey',        'ingredient', 'น้ำผึ้ง',     'มูลค่า 7 ต่อชิ้น ลูกค้าจะเริ่มสั่งหลังปลดล็อก', 900, 900, 10),
  si('equip:blender_speed_1', 'equipment', 'เครื่องปั่นเทอร์โบ ขั้น 1', 'ปั่นเสร็จใน 1.1 วินาที', 300, 300, 2),
  si('equip:blender_speed_2', 'equipment', 'เครื่องปั่นเทอร์โบ ขั้น 2', 'ปั่นเสร็จใน 0.8 วินาที', 800, 800, 5, 'equip:blender_speed_1'),
  si('equip:second_blender',  'equipment', 'เครื่องปั่นเครื่องที่สอง', 'ปั่นได้ 2 โถพร้อมกัน', 1200, 1200, 6),
  si('equip:bell_1',          'equipment', 'กระดิ่งต้อนรับ ขั้น 1', 'ลูกค้ารอได้นานขึ้น 15%', 400, 400, 3),
  si('equip:bell_2',          'equipment', 'กระดิ่งต้อนรับ ขั้น 2', 'ลูกค้ารอได้นานขึ้น 30%', 1000, 1000, 8, 'equip:bell_1'),
  si('decor:plant',       'decor', 'กระถางต้นไม้',     'ต้นไม้เขียวสดชื่นข้างประตู', 120, 180),
  si('decor:balloons',    'decor', 'ลูกโป่ง',          'ลูกโป่งหลากสีเหนือเคาน์เตอร์', 150, 225),
  si('decor:menu_board',  'decor', 'กระดานเมนู',       'กระดานเมนูวาดมือ', 220, 330),
  si('decor:lamp',        'decor', 'โคมไฟแขวน',        'โคมไฟแขวนแสงอุ่น', 300, 450),
  si('decor:fruit_shelf', 'decor', 'ชั้นวางผลไม้',     'ชั้นวางผลไม้สดหลังร้าน', 380, 570),
  si('decor:neon_sign',   'decor', 'ป้ายไฟ',           'ป้ายไฟรูปแก้วน้ำปั่น', 450, 675),
  si('decor:lucky_cat',   'decor', 'แมวกวัก',          'แมวกวักเรียกลูกค้า', 600, 900),
  si('decor:aquarium',    'decor', 'ตู้ปลา',           'ตู้ปลาเล็กมีปลาว่าย', 900, 1350),
  si('skin:beach', 'skin', 'ร้านชายหาด', 'ทรายขาว ร่มชายหาด ลมทะเล', 1200, 1800, 4),
  si('skin:japan', 'skin', 'ร้านญี่ปุ่น', 'ไม้อ่อน ผ้าม่านโนเรน โคมกระดาษ', 2000, 3000, 8),
  si('skin:neon',  'skin', 'ร้านนีออน', 'ผนังมืด ไฟนีออนชมพูฟ้า', 3000, 4500, 12),
];
export const SKINS: readonly { id: SkinId; nameTh: string }[] = [
  { id: 'cafe', nameTh: 'ร้านคาเฟ่สดใส' }, { id: 'beach', nameTh: 'ร้านชายหาด' },
  { id: 'japan', nameTh: 'ร้านญี่ปุ่น' }, { id: 'neon', nameTh: 'ร้านนีออน' },
];
export const STARTER_ITEMS: readonly ItemId[] = ['ing:banana', 'ing:strawberry', 'ing:mango', 'ing:milk', 'ing:ice', 'skin:cafe'];
export const ALL_ITEM_IDS: readonly ItemId[] = [...STARTER_ITEMS, ...SHOP_ITEMS.map((i) => i.id)];

export const SIM = {
  firstSpawnMs: 1000, leaveMs: 800, jarCapacity: 4, maxCopies: 2, maxDtMs: 100, tipMax: 0.5,
  blendMsByTier: [1500, 1100, 800], bellBonusByTier: [0, 0.15, 0.3],
} as const;

export function starsFor(level: LevelDef, coins: number): 0 | 1 | 2 | 3 {
  return level.targets.filter((t) => coins >= t).length as 0 | 1 | 2 | 3;
}
export const levelById = (id: number): LevelDef | undefined => LEVELS.find((l) => l.id === id);
export const shopItem = (id: string): ShopItem | undefined => SHOP_ITEMS.find((i) => i.id === id);
export const ingredient = (id: IngredientId): Ingredient => INGREDIENTS.find((i) => i.id === id)!;
export const rank = (id: RankId): Rank => RANKS.find((r) => r.id === id)!;
export const isItemId = (s: unknown): s is ItemId => typeof s === 'string' && (ALL_ITEM_IDS as readonly string[]).includes(s);
export const unlockedLevel = (highestCleared: number): number => Math.min(MAX_LEVEL, highestCleared + 1);
