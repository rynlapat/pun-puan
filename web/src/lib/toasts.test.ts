import type { RejectReason, SimEvent } from '@pun-puan/shared';
import { describe, expect, it } from 'vitest';
import { eventToast, rejectToast } from './toasts';

describe('rejectToast', () => {
  it.each<[RejectReason, string | null]>([
    ['not_owned', 'ยังไม่ได้ปลดล็อกวัตถุดิบนี้'],
    ['jar_full', 'โถเต็มแล้ว (สูงสุด 4 อย่าง)'],
    ['busy', 'กำลังปั่นอยู่ รอสักครู่'],
    ['jar_ready', 'ปั่นเสร็จแล้ว เสิร์ฟหรือเททิ้งก่อน'],
    ['empty', 'ยังไม่มีวัตถุดิบในโถ'],
    ['not_ready', 'ต้องปั่นก่อนเสิร์ฟ'],
    ['no_customer', 'ลูกค้าคนนี้ไปแล้ว'],
    ['ended', null],
    ['no_blender', null],
  ])('%s → %s', (reason, text) => {
    expect(rejectToast(reason)).toBe(text);
  });
});

describe('eventToast', () => {
  it('served without a tip shows the coins only', () => {
    expect(eventToast({ type: 'served', customerId: 1, pay: 7, tip: 0 })).toBe('+7 เหรียญ');
  });

  it('served with a tip shows the total and the tip', () => {
    expect(eventToast({ type: 'served', customerId: 1, pay: 7, tip: 1 })).toBe('+8 เหรียญ (ทิป 1)');
  });

  it('wrong order and timeout have their own messages', () => {
    expect(eventToast({ type: 'wrong', customerId: 2 })).toBe('ผิดออเดอร์! ลูกค้าเดินออกไป');
    expect(eventToast({ type: 'timeout', customerId: 3 })).toBe('ลูกค้ารอนานเกินไป เดินออกไปแล้ว');
  });

  it.each<SimEvent>([
    { type: 'spawned', customerId: 1 },
    { type: 'added', blender: 0, ingredient: 'banana' },
    { type: 'blendStarted', blender: 0 },
    { type: 'blendDone', blender: 1 },
    { type: 'trashed', blender: 0 },
    { type: 'ended' },
  ])('$type → no toast', (e) => {
    expect(eventToast(e)).toBeNull();
  });
});
