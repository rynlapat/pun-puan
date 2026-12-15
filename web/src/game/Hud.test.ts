import { render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { LEVELS, type SimState } from '@pun-puan/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { motion } from '../lib/settings.svelte';
import { ALL_INGREDIENTS, jar, makeSim } from '../ui/fixtures';
import Hud from './Hud.svelte';

const handlers = () => ({
  onIngredient: vi.fn(),
  onBlend: vi.fn(),
  onTrash: vi.fn(),
  onSelectBlender: vi.fn(),
  onPause: vi.fn(),
});

function renderHud(sim: SimState, toast: string | null = null) {
  const on = handlers();
  const view = render(Hud, { props: { sim, toast, ...on } });
  return { on, ...view };
}

afterEach(() => {
  motion.reduced = false;
});

describe('Hud — top bar', () => {
  it('has the hud test id, the level and the time left', () => {
    renderHud(makeSim({ level: LEVELS[0], timeMs: 2000 }));
    expect(screen.getByTestId('hud')).toBeInTheDocument();
    expect(screen.getByText('ด่าน 1')).toBeInTheDocument();
    expect(screen.getByText('1:58')).toBeInTheDocument();
  });

  it('turns the timer red and pulsing under 10 s', () => {
    renderHud(makeSim({ timeMs: 111_000 }));
    const timer = screen.getByText('0:09');
    expect(timer).toHaveClass('urgent');
    expect(timer).toHaveClass('pulse');
  });

  it('keeps the timer calm at 10 s and does not pulse under reduced motion', () => {
    const calm = renderHud(makeSim({ timeMs: 110_000 }));
    expect(screen.getByText('0:10')).not.toHaveClass('urgent');
    calm.unmount();
    motion.reduced = true;
    renderHud(makeSim({ timeMs: 115_000 }));
    const timer = screen.getByText('0:05');
    expect(timer).toHaveClass('urgent');
    expect(timer).not.toHaveClass('pulse');
  });

  it('shows coins against the 3-star target with the stars reached', () => {
    renderHud(makeSim({ level: LEVELS[0], coins: 70 }));
    expect(screen.getByText('70 / 85')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '2 ดาว' })).toBeInTheDocument();
    const bar = screen.getByRole('progressbar', { name: 'เหรียญ' });
    expect(bar).toHaveAttribute('aria-valuenow', '70');
    expect(bar).toHaveAttribute('aria-valuemax', '85');
  });

  it('pauses from the พัก button', async () => {
    const { on } = renderHud(makeSim());
    const btn = screen.getByRole('button', { name: 'พักเกม' });
    expect(btn).toHaveTextContent('พัก');
    await userEvent.click(btn);
    expect(on.onPause).toHaveBeenCalledTimes(1);
  });
});

describe('Hud — ingredient bar', () => {
  it('has one labelled button per starter, in catalogue order', async () => {
    const { on } = renderHud(makeSim());
    const group = screen.getByRole('group', { name: 'วัตถุดิบ' });
    const buttons = within(group).getAllByRole('button');
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual([
      'ใส่กล้วย (ปุ่ม 1)',
      'ใส่สตรอว์เบอร์รี่ (ปุ่ม 2)',
      'ใส่มะม่วง (ปุ่ม 3)',
      'ใส่นม (ปุ่ม 4)',
      'ใส่น้ำแข็ง (ปุ่ม 5)',
    ]);
    await userEvent.click(screen.getByRole('button', { name: 'ใส่กล้วย (ปุ่ม 1)' }));
    expect(on.onIngredient).toHaveBeenCalledWith('banana');
  });

  it('labels all 15 ingredients with their hotkeys', () => {
    renderHud(makeSim({ ingredients: ALL_INGREDIENTS }));
    expect(within(screen.getByRole('group', { name: 'วัตถุดิบ' })).getAllByRole('button')).toHaveLength(15);
    expect(screen.getByRole('button', { name: 'ใส่มะพร้าว (ปุ่ม 0)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ใส่โยเกิร์ต (ปุ่ม Q)' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ใส่น้ำผึ้ง (ปุ่ม T)' })).toBeInTheDocument();
  });

  it('is disabled while the active blender is not idle', () => {
    renderHud(makeSim({ blenders: [jar(['banana', 'milk'], 'blending', 1200)], timeMs: 500 }));
    for (const b of within(screen.getByRole('group', { name: 'วัตถุดิบ' })).getAllByRole('button')) {
      expect(b).toBeDisabled();
    }
  });

  it('follows the active blender when there are two', () => {
    renderHud(makeSim({ blenders: [jar(['banana'], 'ready'), jar()], activeBlender: 1 }));
    expect(screen.getByRole('button', { name: 'ใส่กล้วย (ปุ่ม 1)' })).toBeEnabled();
  });
});

describe('Hud — blender panel', () => {
  it('asks for ingredients when the jar is empty; ปั่น and เททิ้ง are disabled', () => {
    renderHud(makeSim());
    expect(screen.getByText('เลือกวัตถุดิบ')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ปั่น' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'เททิ้ง' })).toBeDisabled();
  });

  it('groups the jar contents in catalogue order and enables both actions', async () => {
    const { on } = renderHud(makeSim({ blenders: [jar(['milk', 'banana', 'banana'])] }));
    const panel = screen.getByRole('region', { name: 'เครื่องปั่น' });
    const chips = within(panel).getAllByRole('img').filter((el) => el.classList.contains('chip'));
    expect(chips.map((c) => c.getAttribute('aria-label'))).toEqual(['กล้วย ×2', 'นม']);
    expect(screen.queryByText('เลือกวัตถุดิบ')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'ปั่น' }));
    expect(on.onBlend).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: 'เททิ้ง' }));
    expect(on.onTrash).toHaveBeenCalledTimes(1);
  });

  it('shows blending progress; nothing can be pressed while blending', () => {
    renderHud(makeSim({ blenders: [jar(['banana', 'milk'], 'blending', 1500)], blendMs: 1500, timeMs: 600 }));
    expect(screen.getByText('กำลังปั่น…')).toBeInTheDocument();
    const bar = screen.getByRole('progressbar', { name: 'กำลังปั่น' });
    expect(bar).toHaveAttribute('aria-valuenow', '600');
    expect(bar).toHaveAttribute('aria-valuemax', '1500');
    expect(screen.getByRole('button', { name: 'ปั่น' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'เททิ้ง' })).toBeDisabled();
  });

  it('says the drink is ready to serve; only เททิ้ง works', () => {
    renderHud(makeSim({ blenders: [jar(['banana', 'milk'], 'ready')] }));
    expect(screen.getByText('พร้อมเสิร์ฟ — แตะลูกค้า')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ปั่น' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'เททิ้ง' })).toBeEnabled();
  });

  it('has no blender toggles with one blender', () => {
    renderHud(makeSim());
    expect(screen.queryByRole('button', { name: 'เครื่อง 1' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'เครื่อง 2' })).not.toBeInTheDocument();
  });

  it('toggles between two blenders and shows the active jar', async () => {
    const { on } = renderHud(makeSim({ blenders: [jar(['banana'], 'ready'), jar(['mango'])], activeBlender: 1 }));
    const one = screen.getByRole('button', { name: 'เครื่อง 1' });
    const two = screen.getByRole('button', { name: 'เครื่อง 2' });
    expect(one).toHaveAttribute('aria-pressed', 'false');
    expect(two).toHaveAttribute('aria-pressed', 'true');
    expect(within(screen.getByRole('region', { name: 'เครื่องปั่น' })).getByLabelText('มะม่วง')).toBeInTheDocument();
    expect(screen.queryByText('พร้อมเสิร์ฟ — แตะลูกค้า')).not.toBeInTheDocument();
    await userEvent.click(one);
    expect(on.onSelectBlender).toHaveBeenCalledWith(0);
  });
});

describe('Hud — toast', () => {
  it('shows the toast text in a status region', () => {
    renderHud(makeSim(), 'โถเต็มแล้ว (สูงสุด 4 อย่าง)');
    expect(screen.getByRole('status')).toHaveTextContent('โถเต็มแล้ว (สูงสุด 4 อย่าง)');
  });

  it('keeps the status region empty without a toast', () => {
    renderHud(makeSim(), null);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
