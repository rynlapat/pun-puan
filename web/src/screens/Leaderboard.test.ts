import { render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import type { LeaderboardRes, LeaderRow } from '@pun-puan/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../lib/api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../lib/api')>();
  return { ...mod, api: { ...mod.api, leaderboard: vi.fn() } };
});

import { ApiFail, api } from '../lib/api';
import Leaderboard from './Leaderboard.svelte';

const leaderboard = vi.mocked(api.leaderboard);

const row = (rank: number, name: string, flag: string, shopPoints: number, you = false): LeaderRow =>
  ({ rank, name, flag, shopPoints, you });
const TOP: LeaderRow[] = [
  row(1, 'มะปราง', 'TH', 4500),
  row(2, 'Ken', 'JP', 3000, true),
  row(3, 'Anna', 'SE', 1350),
  row(4, 'ส้มโอ', 'LA', 180),
];

function renderBoard(res?: LeaderboardRes) {
  if (res) leaderboard.mockResolvedValue(res);
  const onBack = vi.fn();
  render(Leaderboard, { props: { onBack } });
  return { onBack };
}

const rowOf = (name: string) => screen.getByText(name).closest('tr')!;

beforeEach(() => {
  leaderboard.mockReset();
});

describe('Leaderboard', () => {
  it('loads on open and shows the title and column headers', async () => {
    renderBoard({ rows: TOP, me: TOP[1] });
    expect(screen.getByTestId('screen-leaderboard')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'อันดับร้านเด็ด' })).toBeInTheDocument();
    await screen.findByText('มะปราง');
    expect(leaderboard).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent?.trim())).toEqual(['อันดับ', 'ผู้เล่น', 'แต้มร้าน']);
  });

  it('shows กำลังโหลด… until the answer arrives', async () => {
    leaderboard.mockReturnValue(new Promise(() => {}));
    renderBoard();
    expect(await screen.findByText('กำลังโหลด…')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('renders rank, flag (with the Thai country name), name and points for each row', async () => {
    renderBoard({ rows: TOP, me: TOP[1] });
    await screen.findByText('มะปราง');
    const first = rowOf('มะปราง');
    const cells = within(first).getAllByRole('cell');
    expect(cells[0]).toHaveTextContent('1');
    expect(within(first).getByRole('rowheader')).toHaveTextContent('มะปราง');
    expect(cells.at(-1)).toHaveTextContent('4,500');
    const flag = within(first).getByTitle('ไทย');
    expect(flag).toHaveClass('flag');
    expect(flag).toHaveAttribute('aria-label', 'ไทย');
    expect(flag).toHaveTextContent('🇹🇭');
    expect(within(rowOf('Ken')).getByRole('img', { name: 'ญี่ปุ่น' })).toHaveTextContent('🇯🇵');
    expect(screen.getAllByRole('row')).toHaveLength(1 + TOP.length);
  });

  it('gives ranks 1–3 a gold, silver and bronze badge', async () => {
    renderBoard({ rows: TOP, me: null });
    await screen.findByText('มะปราง');
    expect(rowOf('มะปราง').querySelector('.medal.gold')).not.toBeNull();
    expect(rowOf('Ken').querySelector('.medal.silver')).not.toBeNull();
    expect(rowOf('Anna').querySelector('.medal.bronze')).not.toBeNull();
    expect(rowOf('ส้มโอ').querySelector('.medal')).toBeNull();
  });

  it('marks your own row with (คุณ) and a highlight', async () => {
    renderBoard({ rows: TOP, me: TOP[1] });
    await screen.findByText('Ken');
    expect(within(rowOf('Ken')).getByText('(คุณ)')).toBeInTheDocument();
    expect(rowOf('Ken')).toHaveClass('you');
    expect(rowOf('มะปราง')).not.toHaveClass('you');
    expect(screen.getAllByText('(คุณ)')).toHaveLength(1);
    expect(screen.queryByText('อันดับของคุณ')).not.toBeInTheDocument();
    expect(screen.queryByText('ซื้อของในร้านค้าเพื่อขึ้นอันดับ')).not.toBeInTheDocument();
  });

  it('shows your rank under อันดับของคุณ when you are not in the list', async () => {
    const rows = TOP.map((r) => ({ ...r, you: false }));
    const me = row(57, 'ฉันเอง', 'VN', 120, true);
    renderBoard({ rows, me });
    const mine = await screen.findByRole('region', { name: 'อันดับของคุณ' });
    expect(within(mine).getByText('ฉันเอง')).toBeInTheDocument();
    expect(within(mine).getByText('(คุณ)')).toBeInTheDocument();
    expect(within(mine).getByText('57')).toBeInTheDocument();
    expect(within(mine).getByText('120')).toBeInTheDocument();
    expect(within(mine).getByRole('img', { name: 'เวียดนาม' })).toHaveAttribute('title', 'เวียดนาม');
    expect(within(mine).getByRole('row', { name: /ฉันเอง/ })).toHaveClass('you');
  });

  it('suggests shopping when you have no rank yet', async () => {
    renderBoard({ rows: TOP.map((r) => ({ ...r, you: false })), me: null });
    expect(await screen.findByText('ซื้อของในร้านค้าเพื่อขึ้นอันดับ')).toBeInTheDocument();
    expect(screen.queryByText('(คุณ)')).not.toBeInTheDocument();
  });

  it('says nobody has bought anything yet when the board is empty', async () => {
    renderBoard({ rows: [], me: null });
    expect(await screen.findByText('ยังไม่มีใครซื้อของในร้านเลย')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByText('ซื้อของในร้านค้าเพื่อขึ้นอันดับ')).toBeInTheDocument();
  });

  it('reports a failed load and refetches with ลองใหม่', async () => {
    leaderboard.mockRejectedValueOnce(new ApiFail(0, 'network', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้'));
    leaderboard.mockResolvedValueOnce({ rows: TOP, me: TOP[1] });
    renderBoard();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('โหลดอันดับไม่สำเร็จ');
    expect(alert).toHaveTextContent('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้');
    await userEvent.click(screen.getByRole('button', { name: 'ลองใหม่' }));
    expect(leaderboard).toHaveBeenCalledTimes(2);
    expect(await screen.findByText('มะปราง')).toBeInTheDocument();
    expect(screen.queryByText('โหลดอันดับไม่สำเร็จ')).not.toBeInTheDocument();
  });

  it('goes back with กลับ', async () => {
    const { onBack } = renderBoard({ rows: [], me: null });
    await userEvent.click(screen.getByRole('button', { name: 'กลับ' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
