import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { LEVELS, type RunRes } from '@pun-puan/shared';
import { describe, expect, it, vi } from 'vitest';
import { makeRun, makeSim } from '../ui/fixtures';
import Result from './Result.svelte';

interface Opts { coins?: number; saving?: boolean; run?: RunRes | null; error?: string | null; withNext?: boolean }

function renderResult({ coins = 70, saving = false, run = null, error = null, withNext = false }: Opts = {}) {
  const on = {
    onRetrySave: vi.fn(),
    onReplay: vi.fn(),
    onNext: withNext ? vi.fn() : null,
    onLevels: vi.fn(),
    onShop: vi.fn(),
  };
  const sim = makeSim({ level: LEVELS[0], coins, served: 9, tips: 23, wrong: 1, timedOut: 2, status: 'ended', timeMs: 120_000 });
  render(Result, { props: { level: LEVELS[0], sim, saving, run, error, ...on } });
  return on;
}

const actions = ['เล่นอีกครั้ง', 'เลือกด่าน', 'ร้านค้า'];

describe('Result', () => {
  it('celebrates a passed, saved run with the server numbers and notes', () => {
    renderResult({
      coins: 140,
      run: makeRun({ acceptedCoins: 70, capped: true, stars: 2, newlyUnlocked: 2 }),
    });
    expect(screen.getByTestId('screen-result')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'ผ่านด่าน!' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '2 ดาว' })).toBeInTheDocument();
    expect(screen.getByText('ได้ 70 เหรียญ')).toBeInTheDocument();
    expect(screen.getByText('ระบบปรับเหรียญเป็น 70 ตามเพดานของด่าน')).toBeInTheDocument();
    expect(screen.getByText('ปลดล็อกด่าน 2 แล้ว!')).toBeInTheDocument();
    expect(screen.queryByText(/ต้องได้อย่างน้อย/)).not.toBeInTheDocument();
  });

  it('lists the shift receipt', () => {
    renderResult();
    const rows = screen.getAllByRole('listitem').map((li) => li.textContent?.replace(/\s+/g, ' ').trim());
    expect(rows).toEqual(['เสิร์ฟสำเร็จ 9', 'ทิป 23', 'ผิดออเดอร์ 1', 'ลูกค้าเดินออก 2']);
  });

  it('has no ด่านถัดไป without onNext', () => {
    renderResult({ run: makeRun() });
    expect(screen.queryByRole('button', { name: 'ด่านถัดไป' })).not.toBeInTheDocument();
  });

  it('offers ด่านถัดไป when onNext is given', async () => {
    const on = renderResult({ run: makeRun(), withNext: true });
    await userEvent.click(screen.getByRole('button', { name: 'ด่านถัดไป' }));
    expect(on.onNext).toHaveBeenCalledTimes(1);
  });

  it('wires replay, level select and shop', async () => {
    const on = renderResult({ run: makeRun() });
    await userEvent.click(screen.getByRole('button', { name: 'เล่นอีกครั้ง' }));
    await userEvent.click(screen.getByRole('button', { name: 'เลือกด่าน' }));
    await userEvent.click(screen.getByRole('button', { name: 'ร้านค้า' }));
    expect(on.onReplay).toHaveBeenCalledTimes(1);
    expect(on.onLevels).toHaveBeenCalledTimes(1);
    expect(on.onShop).toHaveBeenCalledTimes(1);
  });

  it('uses local stars and coins before the server answers, and says it is saving', () => {
    renderResult({ coins: 70, saving: true, withNext: true });
    expect(screen.getByRole('heading', { level: 1, name: 'ผ่านด่าน!' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '2 ดาว' })).toBeInTheDocument();
    expect(screen.getByText('ได้ 70 เหรียญ')).toBeInTheDocument();
    expect(screen.getByText('กำลังบันทึก…')).toBeInTheDocument();
    for (const name of [...actions, 'ด่านถัดไป']) expect(screen.getByRole('button', { name })).toBeDisabled();
  });

  it('shows a failed level with the 1-star target', () => {
    renderResult({ coins: 30, run: makeRun({ acceptedCoins: 30, stars: 0, passed: false, bestStars: 0 }) });
    expect(screen.getByRole('heading', { level: 1, name: 'ยังไม่ผ่าน' })).toBeInTheDocument();
    expect(screen.getByText('ต้องได้อย่างน้อย 45 เหรียญ')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '0 ดาว' })).toBeInTheDocument();
    expect(screen.getByText('ได้ 30 เหรียญ')).toBeInTheDocument();
  });

  it('shows a save error with ลองอีกครั้ง, which retries', async () => {
    const on = renderResult({ error: 'บันทึกผลไม่สำเร็จ — เชื่อมต่อเซิร์ฟเวอร์ไม่ได้' });
    expect(screen.getByRole('alert')).toHaveTextContent('บันทึกผลไม่สำเร็จ — เชื่อมต่อเซิร์ฟเวอร์ไม่ได้');
    await userEvent.click(screen.getByRole('button', { name: 'ลองอีกครั้ง' }));
    expect(on.onRetrySave).toHaveBeenCalledTimes(1);
    for (const name of actions) expect(screen.getByRole('button', { name })).toBeEnabled();
  });

  it('has no retry button without an error', () => {
    renderResult({ run: makeRun() });
    expect(screen.queryByRole('button', { name: 'ลองอีกครั้ง' })).not.toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
