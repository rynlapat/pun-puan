import type { RejectReason, SimEvent } from '@pun-puan/shared';

const REJECT_TH: Record<RejectReason, string | null> = {
  not_owned: 'ยังไม่ได้ปลดล็อกวัตถุดิบนี้',
  jar_full: 'โถเต็มแล้ว (สูงสุด 4 อย่าง)',
  busy: 'กำลังปั่นอยู่ รอสักครู่',
  jar_ready: 'ปั่นเสร็จแล้ว เสิร์ฟหรือเททิ้งก่อน',
  empty: 'ยังไม่มีวัตถุดิบในโถ',
  not_ready: 'ต้องปั่นก่อนเสิร์ฟ',
  no_customer: 'ลูกค้าคนนี้ไปแล้ว',
  ended: null,
  no_blender: null,
};

export function rejectToast(r: RejectReason): string | null {
  return REJECT_TH[r] ?? null;
}

export function eventToast(e: SimEvent): string | null {
  switch (e.type) {
    case 'served': {
      const total = e.pay + e.tip;
      return e.tip > 0 ? `+${total} เหรียญ (ทิป ${e.tip})` : `+${total} เหรียญ`;
    }
    case 'wrong':
      return 'ผิดออเดอร์! ลูกค้าเดินออกไป';
    case 'timeout':
      return 'ลูกค้ารอนานเกินไป เดินออกไปแล้ว';
    default:
      return null;
  }
}
