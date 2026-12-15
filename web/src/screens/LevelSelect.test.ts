import { render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { makeProfile } from '../ui/fixtures';
import LevelSelect from './LevelSelect.svelte';

const stars = (...best: number[]) => [...best, ...Array.from({ length: 15 - best.length }, () => 0)];

function renderLevels(over: Parameters<typeof makeProfile>[0] = {}, playDisabled?: boolean) {
  const onPlay = vi.fn();
  const onNav = vi.fn();
  const profile = makeProfile({ coins: 1250, shopPoints: 450, highestCleared: 2, stars: stars(3, 1), ...over });
  render(LevelSelect, { props: { profile, playDisabled, onPlay, onNav } });
  return { onPlay, onNav };
}

const card = (n: number) => screen.getByRole('button', { name: `ด่าน ${n}` });

describe('LevelSelect', () => {
  it('greets the player with name, flag (Thai country name), coins and shop points', () => {
    renderLevels({ flag: 'JP' });
    expect(screen.getByTestId('screen-levels')).toBeInTheDocument();
    expect(screen.getByText('สวัสดี น้องมะม่วง')).toBeInTheDocument();
    const flag = screen.getByRole('img', { name: 'ญี่ปุ่น' });
    expect(flag).toHaveClass('flag');
    expect(flag).toHaveAttribute('title', 'ญี่ปุ่น');
    expect(flag).toHaveTextContent('🇯🇵');
    expect(screen.getByLabelText('1250 เหรียญ')).toBeInTheDocument();
    expect(screen.getByText('แต้มร้าน 450')).toBeInTheDocument();
  });

  it('navigates to shop, leaderboard and settings', async () => {
    const { onNav } = renderLevels();
    await userEvent.click(screen.getByRole('button', { name: 'ร้านค้า' }));
    await userEvent.click(screen.getByRole('button', { name: 'อันดับ' }));
    await userEvent.click(screen.getByRole('button', { name: 'ตั้งค่า' }));
    expect(onNav.mock.calls).toEqual([['shop'], ['leaderboard'], ['settings']]);
  });

  it('lists 15 levels under the heading เลือกด่าน', () => {
    renderLevels();
    expect(screen.getByRole('heading', { level: 1, name: 'เลือกด่าน' })).toBeInTheDocument();
    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('button')).toHaveLength(15);
  });

  it('unlocks up to highestCleared + 1 and locks the rest', async () => {
    const { onPlay } = renderLevels({ highestCleared: 2 });
    for (const n of [1, 2, 3]) expect(card(n)).toBeEnabled();
    for (const n of [4, 9, 15]) expect(card(n)).toBeDisabled();
    expect(card(4)).toHaveTextContent('ล็อกอยู่');
    expect(card(3)).not.toHaveTextContent('ล็อกอยู่');
    await userEvent.click(card(2));
    expect(onPlay).toHaveBeenCalledWith(2);
    await userEvent.click(card(4));
    expect(onPlay).toHaveBeenCalledTimes(1);
  });

  it('shows best stars and the 1-star target on each card', () => {
    renderLevels({ highestCleared: 2, stars: stars(3, 1) });
    expect(within(card(1)).getByRole('img', { name: '3 ดาว' })).toBeInTheDocument();
    expect(within(card(2)).getByRole('img', { name: '1 ดาว' })).toBeInTheDocument();
    expect(within(card(3)).getByRole('img', { name: '0 ดาว' })).toBeInTheDocument();
    expect(card(1)).toHaveTextContent('เป้า 45 เหรียญ');
    expect(card(2)).toHaveTextContent('เป้า 60 เหรียญ');
  });

  it('describes each card for screen readers', () => {
    renderLevels({ highestCleared: 2 });
    expect(card(1)).toHaveAccessibleDescription('3 ดาว เป้า 45 เหรียญ');
    expect(card(4)).toHaveAccessibleDescription(/ล็อกอยู่/);
  });

  it('unlocks every level once level 15 is cleared', () => {
    renderLevels({ highestCleared: 15 });
    expect(card(15)).toBeEnabled();
  });

  it('disables every level and explains why when 3D cannot run', () => {
    renderLevels({ highestCleared: 15 }, true);
    expect(screen.getByText('เบราว์เซอร์นี้แสดงภาพ 3 มิติไม่ได้')).toBeInTheDocument();
    for (const b of within(screen.getByRole('list')).getAllByRole('button')) expect(b).toBeDisabled();
    expect(screen.getByRole('button', { name: 'ร้านค้า' })).toBeEnabled();
  });
});
