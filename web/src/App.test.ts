import { render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { STARTER_ITEMS, type Profile, type RunReq, type RunRes } from '@pun-puan/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  if (typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (media: string) => ({
        matches: false, media, onchange: null,
        addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
        dispatchEvent: () => false,
      }),
    });
  }
});

vi.mock('./scene/Stage.svelte', async () => ({ default: (await import('./test/StageStub.svelte')).default }));
vi.mock('./lib/fpsWatch', async (importOriginal) => {
  const mod = await importOriginal<typeof import('./lib/fpsWatch')>();
  return { ...mod, measureFps: vi.fn(() => () => {}) };
});
vi.mock('./lib/api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('./lib/api')>();
  return {
    ...mod,
    api: { createPlayer: vi.fn(), me: vi.fn(), updateMe: vi.fn(), submitRun: vi.fn(), buy: vi.fn(), equip: vi.fn(), leaderboard: vi.fn() },
    onUnauthorized: vi.fn(mod.onUnauthorized),
  };
});

import App from './App.svelte';
import { ApiFail, api, onUnauthorized } from './lib/api';
import { measureFps } from './lib/fpsWatch';
import { getIdentity, setIdentity } from './lib/identity';
import { settings } from './lib/settings.svelte';

const ID = { playerId: 'p-1', token: 'a'.repeat(64) };
const PROFILE: Profile = {
  playerId: 'p-1', name: 'มะม่วง', flag: 'TH', coins: 40, shopPoints: 0, highestCleared: 0,
  stars: Array.from({ length: 15 }, () => 0), owned: [...STARTER_ITEMS], equippedSkin: 'cafe', equippedDecor: [],
};
const me = vi.mocked(api.me);
const submitRun = vi.mocked(api.submitRun);

function serverForgot() {
  const hook = vi.mocked(onUnauthorized).mock.calls.at(-1)?.[0];
  if (!hook) throw new Error('the App installed no 401 handler');
  hook();
  return new ApiFail(401, 'unauthorized', 'ไม่พบผู้เล่น กรุณาเริ่มใหม่');
}

const stage = () => screen.getByTestId('stage');
const jar = () => screen.getByRole('region', { name: 'เครื่องปั่น' });

async function signedIn(profile: Profile = PROFILE) {
  setIdentity(ID);
  me.mockResolvedValue({ profile });
  const user = userEvent.setup();
  render(App);
  await screen.findByTestId('screen-levels');
  return user;
}

beforeEach(() => {
  localStorage.clear();
  vi.mocked(api.leaderboard).mockResolvedValue({ rows: [], me: null });
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  settings.lowGraphics = false;
  me.mockReset();
  submitRun.mockReset();
  delete (globalThis as { __stageNoWebGL?: boolean }).__stageNoWebGL;
});

describe('App — boot', () => {
  it('shows Welcome when there is no stored player', async () => {
    render(App);
    expect(await screen.findByTestId('screen-welcome')).toBeInTheDocument();
    expect(me).not.toHaveBeenCalled();
    expect(stage()).toHaveAttribute('data-mode', 'menu');
    expect(stage()).toHaveAttribute('data-interactive', 'false');
  });

  it('with a stored player, loads the profile and shows the levels', async () => {
    setIdentity(ID);
    me.mockResolvedValue({ profile: PROFILE });
    render(App);
    expect(await screen.findByTestId('screen-levels')).toBeInTheDocument();
    expect(screen.getByText(/สวัสดี มะม่วง/)).toBeInTheDocument();
    expect(me).toHaveBeenCalledTimes(1);
  });

  it('a 401 forgets the player and shows Welcome with the notice', async () => {
    setIdentity(ID);
    me.mockRejectedValue(new ApiFail(401, 'unauthorized', 'ไม่พบผู้เล่น กรุณาเริ่มใหม่'));
    render(App);
    expect(await screen.findByTestId('screen-welcome')).toBeInTheDocument();
    expect(screen.getByText('ไม่พบข้อมูลผู้เล่นเดิม เริ่มใหม่ได้เลย')).toBeInTheDocument();
    expect(getIdentity()).toBeNull();
  });

  it('a network failure shows a full-screen panel with ลองใหม่, keeping the player', async () => {
    setIdentity(ID);
    me.mockRejectedValueOnce(new ApiFail(0, 'network', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้')).mockResolvedValueOnce({ profile: PROFILE });
    const user = userEvent.setup();
    render(App);
    expect(await screen.findByText('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้')).toBeInTheDocument();
    expect(screen.queryByTestId('screen-welcome')).toBeNull();
    expect(getIdentity()).toEqual(ID);
    await user.click(screen.getByRole('button', { name: 'ลองใหม่' }));
    expect(await screen.findByTestId('screen-levels')).toBeInTheDocument();
    expect(me).toHaveBeenCalledTimes(2);
  });
});

describe('App — 401 after boot', () => {
  it('a 401 in the shop forgets the player, drops the preview and shows Welcome with the notice', async () => {
    const user = await signedIn({ ...PROFILE, coins: 2000, highestCleared: 4 });
    vi.mocked(api.buy).mockImplementation(async () => {
      throw serverForgot();
    });
    await user.click(screen.getByRole('button', { name: 'ร้านค้า' }));
    await user.click(await screen.findByRole('tab', { name: 'ธีมร้าน' }));
    await user.click(within(screen.getByRole('article', { name: 'ร้านชายหาด' })).getByRole('button', { name: 'ดูตัวอย่าง' }));
    expect(stage()).toHaveAttribute('data-skin', 'beach');

    await user.click(within(screen.getByRole('article', { name: 'ร้านชายหาด' })).getByRole('button', { name: 'ซื้อ' }));
    expect(await screen.findByTestId('screen-welcome')).toBeInTheDocument();
    expect(screen.getByText('ไม่พบข้อมูลผู้เล่นเดิม เริ่มใหม่ได้เลย')).toBeInTheDocument();
    expect(screen.queryByTestId('screen-shop')).toBeNull();
    expect(getIdentity()).toBeNull();
    expect(stage()).toHaveAttribute('data-skin', 'cafe');
    expect(stage()).toHaveAttribute('data-mode', 'menu');
  });

  it('a 401 while a level is saved stops the session and shows Welcome', async () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    submitRun.mockImplementation(async () => {
      throw serverForgot();
    });
    const user = await signedIn();
    await user.click(screen.getByRole('button', { name: 'ด่าน 1' }));
    await screen.findByTestId('hud');
    vi.advanceTimersByTime(121_000);
    expect(await screen.findByTestId('screen-welcome')).toBeInTheDocument();
    expect(screen.getByText('ไม่พบข้อมูลผู้เล่นเดิม เริ่มใหม่ได้เลย')).toBeInTheDocument();
    expect(screen.queryByTestId('hud')).toBeNull();
    expect(screen.queryByTestId('screen-result')).toBeNull();
    expect(stage()).toHaveAttribute('data-mode', 'menu');
    expect(getIdentity()).toBeNull();
    expect(submitRun).toHaveBeenCalledTimes(1);
  });

  it('a new player made after that is kept', async () => {
    const user = await signedIn();
    vi.mocked(api.leaderboard).mockImplementation(async () => {
      throw serverForgot();
    });
    await user.click(screen.getByRole('button', { name: 'อันดับ' }));
    expect(await screen.findByTestId('screen-welcome')).toBeInTheDocument();
    vi.mocked(api.createPlayer).mockResolvedValue({ playerId: 'p-9', token: 'b'.repeat(64), profile: { ...PROFILE, playerId: 'p-9', name: 'ส้ม' } });
    await user.type(screen.getByRole('textbox', { name: 'ชื่อผู้เล่น' }), 'ส้ม');
    await user.click(screen.getByRole('button', { name: 'เปิดร้าน!' }));
    expect(await screen.findByText(/สวัสดี ส้ม/)).toBeInTheDocument();
    expect(getIdentity()).toEqual({ playerId: 'p-9', token: 'b'.repeat(64) });
  });
});

describe('App — screens', () => {
  it('Welcome stores the new player and opens the levels', async () => {
    vi.mocked(api.createPlayer).mockResolvedValue({ playerId: 'p-9', token: 'b'.repeat(64), profile: { ...PROFILE, playerId: 'p-9', name: 'ส้ม' } });
    const user = userEvent.setup();
    render(App);
    await user.type(await screen.findByRole('textbox', { name: 'ชื่อผู้เล่น' }), 'ส้ม');
    await user.click(screen.getByRole('button', { name: 'เปิดร้าน!' }));
    expect(await screen.findByTestId('screen-levels')).toBeInTheDocument();
    expect(screen.getByText(/สวัสดี ส้ม/)).toBeInTheDocument();
    expect(getIdentity()).toEqual({ playerId: 'p-9', token: 'b'.repeat(64) });
  });

  it('without WebGL the level buttons are disabled', async () => {
    (globalThis as { __stageNoWebGL?: boolean }).__stageNoWebGL = true;
    await signedIn();
    expect(screen.getByText('เบราว์เซอร์นี้แสดงภาพ 3 มิติไม่ได้')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ด่าน 1' })).toBeDisabled();
  });

  it('the stage shows the equipped look and owned bins behind the menus', async () => {
    await signedIn({
      ...PROFILE,
      owned: [...STARTER_ITEMS, 'ing:kiwi', 'skin:beach', 'decor:plant', 'equip:second_blender'],
      equippedSkin: 'beach',
      equippedDecor: ['plant'],
    });
    expect(stage()).toHaveAttribute('data-skin', 'beach');
    expect(stage()).toHaveAttribute('data-decor', 'plant');
    expect(stage()).toHaveAttribute('data-blenders', '2');
    expect(stage()).toHaveAttribute('data-ingredients', 'banana strawberry mango milk ice kiwi');
    expect(stage()).toHaveAttribute('data-quality', 'high');
  });

  it('a refused purchase reloads the profile: the shop and then the level select show the server numbers', async () => {
    const user = await signedIn({ ...PROFILE, coins: 881, shopPoints: 3330 });
    vi.mocked(api.buy).mockRejectedValue(new ApiFail(409, 'not_enough_coins', 'เหรียญไม่พอ'));
    me.mockResolvedValue({ profile: { ...PROFILE, coins: 431, shopPoints: 4005 } });
    await user.click(screen.getByRole('button', { name: 'ร้านค้า' }));
    await user.click(await screen.findByRole('tab', { name: 'ของตกแต่ง' }));
    await user.click(within(screen.getByRole('article', { name: 'แมวกวัก' })).getByRole('button', { name: 'ซื้อ' }));
    await vi.waitFor(() => expect(screen.getByText('แต้มร้าน 4,005')).toBeInTheDocument());
    expect(me).toHaveBeenCalledTimes(2);
    await user.keyboard('{Escape}');
    expect(await screen.findByTestId('screen-levels')).toBeInTheDocument();
    expect(screen.getByLabelText('431 เหรียญ')).toBeInTheDocument();
  });

  it('tells the stage the shop panel is docked only while the shop is open', async () => {
    const user = await signedIn();
    expect(stage()).toHaveAttribute('data-shop-docked', 'false');
    await user.click(screen.getByRole('button', { name: 'ร้านค้า' }));
    await screen.findByTestId('screen-shop');
    expect(stage()).toHaveAttribute('data-shop-docked', 'true');
    await user.keyboard('{Escape}');
    await screen.findByTestId('screen-levels');
    expect(stage()).toHaveAttribute('data-shop-docked', 'false');
    await user.click(screen.getByRole('button', { name: 'ด่าน 1' }));
    await screen.findByTestId('hud');
    expect(stage()).toHaveAttribute('data-shop-docked', 'false');
  });

  it('the menu buttons open the leaderboard, settings and shop, and กลับ comes back', async () => {
    const user = await signedIn();
    await user.click(screen.getByRole('button', { name: 'อันดับ' }));
    expect(await screen.findByTestId('screen-leaderboard')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /กลับ/ }));
    expect(await screen.findByTestId('screen-levels')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'ตั้งค่า' }));
    expect(await screen.findByTestId('screen-settings')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /กลับ/ }));
    expect(await screen.findByTestId('screen-levels')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'ร้านค้า' }));
    expect(await screen.findByTestId('screen-shop')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /กลับ/ }));
    expect(await screen.findByTestId('screen-levels')).toBeInTheDocument();
  });
});

describe('App — playing a level', () => {
  it('HUD over an interactive stage; keys and taps reach the game; Esc pauses; quitting submits nothing', async () => {
    const user = await signedIn();
    await user.click(screen.getByRole('button', { name: 'ด่าน 1' }));
    expect(await screen.findByTestId('hud')).toBeInTheDocument();
    expect(screen.queryByTestId('screen-levels')).toBeNull();
    expect(stage()).toHaveAttribute('data-mode', 'play');
    expect(stage()).toHaveAttribute('data-interactive', 'true');

    await user.keyboard('1');
    expect(within(jar()).getByLabelText('กล้วย')).toBeInTheDocument();
    await user.keyboard('{Control>}2{/Control}');
    expect(within(jar()).queryByLabelText('สตรอว์เบอร์รี่')).toBeNull();
    await user.click(screen.getByTestId('stage-bin'));
    expect(within(jar()).getByLabelText('กล้วย ×2')).toBeInTheDocument();
    await user.click(screen.getByTestId('stage-blender'));
    expect(within(jar()).getByText('กำลังปั่น…')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(await screen.findByTestId('screen-pause')).toBeInTheDocument();
    expect(stage()).toHaveAttribute('data-interactive', 'false');
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('screen-pause')).toBeNull();
    expect(stage()).toHaveAttribute('data-interactive', 'true');

    await user.click(screen.getByRole('button', { name: 'พักเกม' }));
    expect(await screen.findByTestId('screen-pause')).toBeInTheDocument();
    await user.keyboard('3');
    expect(within(jar()).queryByLabelText('มะม่วง')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'ออกจากด่าน' }));
    expect(await screen.findByTestId('screen-levels')).toBeInTheDocument();
    expect(screen.queryByTestId('hud')).toBeNull();
    expect(stage()).toHaveAttribute('data-mode', 'menu');
    expect(submitRun).not.toHaveBeenCalled();
  });

  it('holding Esc pauses once: its auto-repeats neither resume nor pause again', async () => {
    const user = await signedIn();
    await user.click(screen.getByRole('button', { name: 'ด่าน 1' }));
    await screen.findByTestId('hud');
    await user.keyboard('{Escape>6/}');
    expect(screen.getByTestId('screen-pause')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'เล่นต่อ' })).toHaveFocus();
    expect(stage()).toHaveAttribute('data-interactive', 'false');
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('screen-pause')).toBeNull();
    expect(stage()).toHaveAttribute('data-interactive', 'true');
    await user.keyboard('{Escape>3/}');
    expect(await screen.findByTestId('screen-pause')).toBeInTheDocument();
  });

  it('while paused the dialog keeps its own keys: Tab moves focus, Space presses เล่นต่อ', async () => {
    const user = await signedIn();
    await user.click(screen.getByRole('button', { name: 'ด่าน 1' }));
    await user.keyboard('{Escape}');
    const resume = await screen.findByRole('button', { name: 'เล่นต่อ' });
    expect(resume).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'ออกจากด่าน' })).toHaveFocus();
    await user.tab();
    expect(resume).toHaveFocus();
    await user.keyboard('[Space]');
    expect(screen.queryByTestId('screen-pause')).toBeNull();
    expect(stage()).toHaveAttribute('data-interactive', 'true');
  });

  it('at the end it saves once, shows the result, offers the next level and keeps the server profile', async () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    const saved: Profile = { ...PROFILE, coins: 123, highestCleared: 1, stars: [2, ...PROFILE.stars.slice(1)] };
    submitRun.mockImplementation(async (req: RunReq): Promise<RunRes> => ({
      acceptedCoins: req.coins, capped: false, stars: 2, passed: true, bestStars: 2, newlyUnlocked: 2, profile: saved,
    }));
    const user = await signedIn();
    await user.click(screen.getByRole('button', { name: 'ด่าน 1' }));
    await screen.findByTestId('hud');

    vi.advanceTimersByTime(121_000);
    expect(await screen.findByTestId('screen-result')).toBeInTheDocument();
    expect(screen.queryByTestId('hud')).toBeNull();
    expect(submitRun).toHaveBeenCalledTimes(1);
    expect(submitRun).toHaveBeenCalledWith({ levelId: 1, coins: 0, served: 0, wrong: 0, timedOut: expect.any(Number) });

    const next = await screen.findByRole('button', { name: 'ด่านถัดไป' });
    await vi.waitFor(() => expect(next).toBeEnabled());
    vi.advanceTimersByTime(5_000);
    expect(submitRun).toHaveBeenCalledTimes(1);

    await user.click(next);
    expect(await screen.findByText('ด่าน 2')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await user.click(await screen.findByRole('button', { name: 'ออกจากด่าน' }));
    expect(await screen.findByTestId('screen-levels')).toBeInTheDocument();
    expect(screen.getByLabelText('123 เหรียญ')).toBeInTheDocument();
    expect(submitRun).toHaveBeenCalledTimes(1);
  });

  it('a run the server does not pass offers no next level; เล่นอีกครั้ง plays the same level again', async () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    submitRun.mockImplementation(async (req: RunReq): Promise<RunRes> => ({
      acceptedCoins: req.coins, capped: false, stars: 0, passed: false, bestStars: 0, newlyUnlocked: null, profile: PROFILE,
    }));
    const user = await signedIn();
    await user.click(screen.getByRole('button', { name: 'ด่าน 1' }));
    await screen.findByTestId('hud');
    vi.advanceTimersByTime(121_000);
    const again = await screen.findByRole('button', { name: 'เล่นอีกครั้ง' });
    await vi.waitFor(() => expect(again).toBeEnabled());
    expect(screen.getByRole('heading', { name: 'ยังไม่ผ่าน' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'ด่านถัดไป' })).toBeNull();
    await user.click(again);
    expect(await screen.findByTestId('hud')).toBeInTheDocument();
    expect(screen.getByText('ด่าน 1')).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveTextContent('2:00');
  });

  it('a failed save shows the error; ลองอีกครั้ง sends the same result again', async () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
    submitRun
      .mockRejectedValueOnce(new ApiFail(0, 'network', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้'))
      .mockImplementationOnce(async (req: RunReq): Promise<RunRes> => ({
        acceptedCoins: req.coins, capped: false, stars: 0, passed: false, bestStars: 0, newlyUnlocked: null, profile: PROFILE,
      }));
    const user = await signedIn();
    await user.click(screen.getByRole('button', { name: 'ด่าน 1' }));
    await screen.findByTestId('hud');
    vi.advanceTimersByTime(121_000);
    expect(await screen.findByText('บันทึกผลไม่สำเร็จ — เชื่อมต่อเซิร์ฟเวอร์ไม่ได้')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'ลองอีกครั้ง' }));
    await vi.waitFor(() => expect(screen.queryByText(/บันทึกผลไม่สำเร็จ/)).toBeNull());
    expect(submitRun).toHaveBeenCalledTimes(2);
    expect(submitRun.mock.calls[1]![0]).toEqual(submitRun.mock.calls[0]![0]);
  });
});

describe('App — slow machine hint', () => {
  const watch = vi.mocked(measureFps);
  const sampled = (fps: number) => {
    const call = watch.mock.calls.at(-1);
    if (!call) throw new Error('no frame-rate sample was started');
    call[1](fps);
  };
  const HINT = 'เครื่องนี้แสดงภาพช้า ลองใช้กราฟิกแบบประหยัดไหม?';
  const isHint = (_: string, el: Element | null) => el?.tagName === 'P' && el.textContent === HINT;
  const hint = () => screen.queryByText(isHint);
  async function quitLevel(user: Awaited<ReturnType<typeof signedIn>>) {
    await user.keyboard('{Escape}');
    await user.click(await screen.findByRole('button', { name: 'ออกจากด่าน' }));
    await screen.findByTestId('screen-levels');
  }

  it('a slow start on high graphics suggests กราฟิกแบบประหยัด; one click switches, and it never comes back', async () => {
    const user = await signedIn();
    await user.click(screen.getByRole('button', { name: 'ด่าน 1' }));
    await screen.findByTestId('hud');
    expect(watch).toHaveBeenCalledTimes(1);
    expect(hint()).toBeNull();
    sampled(12);
    expect(await screen.findByText(isHint)).toBeInTheDocument();
    expect(stage()).toHaveAttribute('data-quality', 'high');
    expect(screen.getByTestId('hud')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'เปิดกราฟิกแบบประหยัด' }));
    expect(stage()).toHaveAttribute('data-quality', 'low');
    expect(JSON.parse(localStorage.getItem('pun-puan.settings.v1')!)).toEqual({ lowGraphics: true });
    expect(hint()).toBeNull();

    await quitLevel(user);
    settings.lowGraphics = false;
    await user.click(screen.getByRole('button', { name: 'ด่าน 1' }));
    await screen.findByTestId('hud');
    expect(watch).toHaveBeenCalledTimes(1);
    expect(hint()).toBeNull();
  });

  it('a smooth start shows nothing and is timed again next level; ไม่เป็นไร hides the hint for the session', async () => {
    const user = await signedIn();
    await user.click(screen.getByRole('button', { name: 'ด่าน 1' }));
    await screen.findByTestId('hud');
    sampled(58);
    await Promise.resolve();
    expect(hint()).toBeNull();

    await quitLevel(user);
    await user.click(screen.getByRole('button', { name: 'ด่าน 1' }));
    await screen.findByTestId('hud');
    expect(watch).toHaveBeenCalledTimes(2);
    sampled(29.5);
    expect(await screen.findByText(isHint)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'ไม่เป็นไร' }));
    expect(hint()).toBeNull();
    expect(stage()).toHaveAttribute('data-quality', 'high');

    await quitLevel(user);
    await user.click(screen.getByRole('button', { name: 'ด่าน 1' }));
    await screen.findByTestId('hud');
    expect(watch).toHaveBeenCalledTimes(2);
  });

  it('is not timed on low graphics', async () => {
    settings.lowGraphics = true;
    const user = await signedIn();
    await user.click(screen.getByRole('button', { name: 'ด่าน 1' }));
    await screen.findByTestId('hud');
    expect(watch).not.toHaveBeenCalled();
  });

  it('drops the sample when the level is paused or left', async () => {
    const user = await signedIn();
    await user.click(screen.getByRole('button', { name: 'ด่าน 1' }));
    await screen.findByTestId('hud');
    const keep = watch.mock.calls.at(-1)![2]!.keep!;
    expect(keep()).toBe(true);
    await user.keyboard('{Escape}');
    expect(keep()).toBe(false);
    await user.click(await screen.findByRole('button', { name: 'เล่นต่อ' }));
    expect(keep()).toBe(true);
    await quitLevel(user);
    expect(keep()).toBe(false);
  });
});
