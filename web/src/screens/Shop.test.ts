import { render, screen, waitFor, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { ERROR_TH, STARTER_ITEMS, type ItemId, type Profile, type ProfileRes } from '@pun-puan/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { motion } from '../lib/settings.svelte';
import { makeProfile } from '../ui/fixtures';

vi.mock('../lib/api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../lib/api')>();
  return { ...mod, api: { ...mod.api, buy: vi.fn(), equip: vi.fn(), me: vi.fn() } };
});

import { ApiFail, api } from '../lib/api';
import Shop from './Shop.svelte';

const buy = vi.mocked(api.buy);
const equip = vi.mocked(api.equip);
const me = vi.mocked(api.me);

const own = (...ids: ItemId[]): ItemId[] => [...STARTER_ITEMS, ...ids];

function renderShop(over: Partial<Profile> = {}) {
  const calls: string[] = [];
  const onProfile = vi.fn();
  const onPreview = vi.fn((look: unknown) => calls.push(look === null ? 'preview:null' : 'preview'));
  const onBack = vi.fn(() => calls.push('back'));
  const profile = makeProfile({ coins: 1000, shopPoints: 450, ...over });
  const r = render(Shop, { props: { profile, onProfile, onPreview, onBack } });
  const rerender = (p: Profile) => r.rerender({ profile: p, onProfile, onPreview, onBack });
  return { onProfile, onPreview, onBack, calls, profile, rerender };
}

const card = (name: string) => screen.getByRole('article', { name });
const button = (cardName: string, name: string) => within(card(cardName)).getByRole('button', { name });
const openTab = (name: string) => userEvent.click(screen.getByRole('tab', { name }));
const answer = (p: Partial<Profile>): ProfileRes => ({ profile: makeProfile(p) });

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  buy.mockReset();
  equip.mockReset();
  me.mockReset();
  me.mockRejectedValue(new ApiFail(0, 'network', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้'));
});
afterEach(() => {
  motion.reduced = false;
});

describe('Shop', () => {
  it('shows the title, coins, shop points and a back button', () => {
    renderShop({ coins: 1250, shopPoints: 450 });
    expect(screen.getByTestId('screen-shop')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'ร้านค้า' })).toBeInTheDocument();
    expect(screen.getByLabelText('1250 เหรียญ')).toBeInTheDocument();
    expect(screen.getByText('แต้มร้าน 450')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'กลับ' })).toBeEnabled();
  });

  it('the wallet follows each new profile: at once under reduced motion, else counting to it', async () => {
    const { rerender } = renderShop({ coins: 300, shopPoints: 0 });
    motion.reduced = true;
    await rerender(makeProfile({ coins: 180, shopPoints: 180 }));
    expect(screen.getByLabelText('180 เหรียญ')).toBeInTheDocument();
    expect(screen.getByText('แต้มร้าน 180')).toBeInTheDocument();
    motion.reduced = false;
    await rerender(makeProfile({ coins: 60, shopPoints: 300 }));
    await waitFor(() => expect(screen.getByLabelText('60 เหรียญ')).toBeInTheDocument());
    expect(screen.getByText('แต้มร้าน 300')).toBeInTheDocument();
  });

  it('has 4 tabs in a tablist, ingredients selected first', () => {
    renderShop();
    const tabs = within(screen.getByRole('tablist')).getAllByRole('tab');
    expect(tabs.map((t) => t.textContent?.trim())).toEqual(['วัตถุดิบ', 'อุปกรณ์', 'ของตกแต่ง', 'ธีมร้าน']);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(tabs.slice(1).map((t) => t.getAttribute('aria-selected'))).toEqual(['false', 'false', 'false']);
    expect(screen.getByRole('tabpanel', { name: 'วัตถุดิบ' })).toBeInTheDocument();
  });

  it('ingredient tab shows 10 cards with name, colour chip, description, price and points', () => {
    renderShop({ highestCleared: 1 });
    expect(within(screen.getByRole('tabpanel')).getAllByRole('article')).toHaveLength(10);
    const blueberry = card('บลูเบอร์รี่');
    expect(within(blueberry).getByRole('img', { name: 'บลูเบอร์รี่' })).toBeInTheDocument();
    expect(blueberry).toHaveTextContent('มูลค่า 7 ต่อชิ้น ลูกค้าจะเริ่มสั่งหลังปลดล็อก');
    expect(blueberry).toHaveTextContent('ราคา 150');
    expect(blueberry).toHaveTextContent('+150 แต้มร้าน');
  });

  it('locks blueberry until level 1 is cleared', () => {
    renderShop({ highestCleared: 0, coins: 5000 });
    expect(button('บลูเบอร์รี่', 'ต้องผ่านด่าน 1 ก่อน')).toBeDisabled();
  });

  it('with 100 coins and level 10 cleared, honey says เหรียญไม่พอ (disabled)', () => {
    renderShop({ coins: 100, highestCleared: 10 });
    expect(button('น้ำผึ้ง', 'เหรียญไม่พอ')).toBeDisabled();
    expect(card('น้ำผึ้ง')).toHaveTextContent('ขาดอีก 800 เหรียญ');
  });

  it('an owned ingredient says มีแล้ว (disabled)', () => {
    renderShop({ highestCleared: 3, owned: own('ing:blueberry') });
    expect(button('บลูเบอร์รี่', 'มีแล้ว')).toBeDisabled();
    expect(button('แตงโม', 'ซื้อ')).toBeEnabled();
  });

  it('equipment tier 2 names the missing tier 1', async () => {
    renderShop({ highestCleared: 5 });
    await openTab('อุปกรณ์');
    expect(button('เครื่องปั่นเทอร์โบ ขั้น 2', 'ต้องมี เครื่องปั่นเทอร์โบ ขั้น 1 ก่อน')).toBeDisabled();
    expect(button('เครื่องปั่นเทอร์โบ ขั้น 1', 'ซื้อ')).toBeEnabled();
  });

  it('buying: api.buy, then onProfile with the answer and a toast', async () => {
    const { onProfile } = renderShop({ coins: 300 });
    const res = answer({ coins: 180, shopPoints: 630, owned: own('decor:plant'), equippedDecor: ['plant'] });
    buy.mockResolvedValue(res);
    await openTab('ของตกแต่ง');
    await userEvent.click(button('กระถางต้นไม้', 'ซื้อ'));
    expect(buy).toHaveBeenCalledWith('decor:plant');
    await waitFor(() => expect(onProfile).toHaveBeenCalledWith(res.profile));
    expect(screen.getByRole('status')).toHaveTextContent('ซื้อ กระถางต้นไม้ แล้ว! +180 แต้มร้าน');
  });

  it('disables every button while a request is in flight', async () => {
    const { onProfile } = renderShop({ coins: 300 });
    const pending = deferred<ProfileRes>();
    buy.mockReturnValue(pending.promise);
    await openTab('ของตกแต่ง');
    await userEvent.click(button('กระถางต้นไม้', 'ซื้อ'));
    const all = screen.getAllByRole('button');
    expect(all.length).toBeGreaterThan(10);
    for (const b of all) expect(b).toBeDisabled();
    await userEvent.click(button('ลูกโป่ง', 'ซื้อ'));
    expect(buy).toHaveBeenCalledTimes(1);

    pending.resolve(answer({ coins: 180, owned: own('decor:plant'), equippedDecor: ['plant'] }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'กลับ' })).toBeEnabled());
    expect(onProfile).toHaveBeenCalledTimes(1);
    expect(button('ลูกโป่ง', 'ซื้อ')).toBeEnabled();
  });

  it('shows the server message when a request fails, and changes nothing if the profile cannot be reloaded', async () => {
    const { onProfile } = renderShop({ coins: 300 });
    buy.mockRejectedValue(new ApiFail(409, 'not_enough_coins', ERROR_TH.not_enough_coins));
    await openTab('ของตกแต่ง');
    await userEvent.click(button('กระถางต้นไม้', 'ซื้อ'));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('เหรียญไม่พอ'));
    await waitFor(() => expect(button('กระถางต้นไม้', 'ซื้อ')).toBeEnabled());
    expect(me).toHaveBeenCalledTimes(1);
    expect(onProfile).not.toHaveBeenCalled();
  });

  it('after a refused purchase it reloads the profile and redraws the wallet and cards from it (QA N1)', async () => {
    motion.reduced = true;
    const stale = { coins: 881, shopPoints: 3330, owned: own('decor:plant'), equippedDecor: ['plant'] as Profile['equippedDecor'] };
    const r = renderShop(stale);
    r.onProfile.mockImplementation((p: Profile) => void r.rerender(p));
    const fresh = answer({ ...stale, coins: 431, shopPoints: 4005, owned: own('decor:plant', 'decor:neon_sign'), equippedDecor: ['plant', 'neon_sign'] });
    buy.mockRejectedValue(new ApiFail(409, 'not_enough_coins', ERROR_TH.not_enough_coins));
    me.mockResolvedValue(fresh);
    await openTab('ของตกแต่ง');
    expect(button('ป้ายไฟ', 'ซื้อ')).toBeEnabled();
    await userEvent.click(button('แมวกวัก', 'ซื้อ'));

    await waitFor(() => expect(r.onProfile).toHaveBeenCalledWith(fresh.profile));
    expect(me).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent('เหรียญไม่พอ');
    expect(screen.getByLabelText('431 เหรียญ')).toBeInTheDocument();
    expect(screen.getByText('แต้มร้าน 4,005')).toBeInTheDocument();
    expect(button('ป้ายไฟ', 'เก็บออก')).toBeEnabled();
    await waitFor(() => expect(button('แมวกวัก', 'เหรียญไม่พอ')).toBeDisabled());
    expect(card('แมวกวัก')).toHaveTextContent('ขาดอีก 169 เหรียญ');
  });

  it('a refused equip reloads the profile too, and keeps a preview on top of it', async () => {
    const { onProfile, onPreview } = renderShop({ owned: own('decor:plant'), equippedDecor: [] });
    const fresh = answer({ owned: own('decor:plant', 'decor:lamp'), equippedDecor: ['lamp'] });
    equip.mockRejectedValue(new ApiFail(409, 'not_owned', ERROR_TH.not_owned));
    me.mockResolvedValue(fresh);
    await openTab('ของตกแต่ง');
    await userEvent.click(button('ป้ายไฟ', 'ดูตัวอย่าง'));
    await userEvent.click(button('กระถางต้นไม้', 'วางในร้าน'));
    await waitFor(() => expect(onProfile).toHaveBeenCalledWith(fresh.profile));
    expect(onPreview).toHaveBeenLastCalledWith({ skin: 'cafe', decor: ['lamp', 'neon_sign'], secondBlender: false });
    expect(screen.getByRole('status')).toHaveTextContent(ERROR_TH.not_owned);
  });

  it('does not reload after a network failure, a server error or a 401 (the App handles that one)', async () => {
    const { onProfile } = renderShop({ coins: 300 });
    me.mockResolvedValue(answer({ coins: 5 }));
    await openTab('ของตกแต่ง');
    for (const fail of [
      new ApiFail(0, 'network', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้'),
      new ApiFail(500, 'internal', ERROR_TH.internal),
      new ApiFail(401, 'unauthorized', ERROR_TH.unauthorized),
    ]) {
      buy.mockRejectedValueOnce(fail);
      await userEvent.click(button('กระถางต้นไม้', 'ซื้อ'));
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(fail.message));
      await waitFor(() => expect(button('กระถางต้นไม้', 'ซื้อ')).toBeEnabled());
    }
    expect(me).not.toHaveBeenCalled();
    expect(onProfile).not.toHaveBeenCalled();
  });

  it('a placed decoration shows เก็บออก, which stores it', async () => {
    const { onProfile } = renderShop({ owned: own('decor:plant'), equippedDecor: ['plant'] });
    const res = answer({ owned: own('decor:plant'), equippedDecor: [] });
    equip.mockResolvedValue(res);
    await openTab('ของตกแต่ง');
    await userEvent.click(button('กระถางต้นไม้', 'เก็บออก'));
    expect(equip).toHaveBeenCalledWith('decor:plant', false);
    await waitFor(() => expect(onProfile).toHaveBeenCalledWith(res.profile));
    expect(screen.getByRole('status')).toHaveTextContent('เก็บ กระถางต้นไม้ แล้ว');
  });

  it('a stored decoration shows วางในร้าน, which places it', async () => {
    const { onProfile } = renderShop({ owned: own('decor:plant'), equippedDecor: [] });
    const res = answer({ owned: own('decor:plant'), equippedDecor: ['plant'] });
    equip.mockResolvedValue(res);
    await openTab('ของตกแต่ง');
    await userEvent.click(button('กระถางต้นไม้', 'วางในร้าน'));
    expect(equip).toHaveBeenCalledWith('decor:plant', true);
    await waitFor(() => expect(onProfile).toHaveBeenCalledWith(res.profile));
    expect(screen.getByRole('status')).toHaveTextContent('วาง กระถางต้นไม้ ในร้านแล้ว');
  });

  it('themes: the café in use says ใช้อยู่; an owned theme can be switched to', async () => {
    const { onProfile } = renderShop({ owned: own('skin:beach'), highestCleared: 4 });
    const res = answer({ owned: own('skin:beach'), equippedSkin: 'beach' });
    equip.mockResolvedValue(res);
    await openTab('ธีมร้าน');
    expect(within(screen.getByRole('tabpanel')).getAllByRole('article')).toHaveLength(4);
    expect(button('ร้านคาเฟ่สดใส', 'ใช้อยู่')).toBeDisabled();
    await userEvent.click(button('ร้านชายหาด', 'ใช้ธีมนี้'));
    expect(equip).toHaveBeenCalledWith('skin:beach', true);
    await waitFor(() => expect(onProfile).toHaveBeenCalledWith(res.profile));
  });

  it('ดูตัวอย่าง on a theme previews it over the current look; เลิกดูตัวอย่าง stops', async () => {
    const { onPreview } = renderShop({ owned: own('decor:plant'), equippedDecor: ['plant'] });
    await openTab('ธีมร้าน');
    await userEvent.click(button('ร้านชายหาด', 'ดูตัวอย่าง'));
    expect(onPreview).toHaveBeenLastCalledWith({ skin: 'beach', decor: ['plant'], secondBlender: false });
    await userEvent.click(button('ร้านชายหาด', 'เลิกดูตัวอย่าง'));
    expect(onPreview).toHaveBeenLastCalledWith(null);
    expect(button('ร้านชายหาด', 'ดูตัวอย่าง')).toBeEnabled();
  });

  it('shows one preview at a time', async () => {
    const { onPreview } = renderShop();
    await openTab('ธีมร้าน');
    await userEvent.click(button('ร้านชายหาด', 'ดูตัวอย่าง'));
    await userEvent.click(button('ร้านนีออน', 'ดูตัวอย่าง'));
    expect(onPreview).toHaveBeenLastCalledWith(expect.objectContaining({ skin: 'neon' }));
    expect(button('ร้านชายหาด', 'ดูตัวอย่าง')).toBeEnabled();
    expect(button('ร้านนีออน', 'เลิกดูตัวอย่าง')).toBeEnabled();
  });

  it('ดูตัวอย่าง on a decoration adds it to the current look', async () => {
    const { onPreview } = renderShop({ owned: own('decor:plant'), equippedDecor: ['plant'] });
    await openTab('ของตกแต่ง');
    await userEvent.click(button('โคมไฟแขวน', 'ดูตัวอย่าง'));
    expect(onPreview).toHaveBeenLastCalledWith({ skin: 'cafe', decor: ['plant', 'lamp'], secondBlender: false });
  });

  it('buying the previewed item clears the preview', async () => {
    const { onPreview, onProfile } = renderShop({ coins: 300 });
    buy.mockResolvedValue(answer({ coins: 0, owned: own('decor:lamp'), equippedDecor: ['lamp'] }));
    await openTab('ของตกแต่ง');
    await userEvent.click(button('โคมไฟแขวน', 'ดูตัวอย่าง'));
    await userEvent.click(button('โคมไฟแขวน', 'ซื้อ'));
    await waitFor(() => expect(onProfile).toHaveBeenCalled());
    expect(onPreview).toHaveBeenLastCalledWith(null);
  });

  it('the preview pill names what is previewed, and its × stops the preview', async () => {
    const { onPreview } = renderShop();
    await openTab('ธีมร้าน');
    await userEvent.click(button('ร้านชายหาด', 'ดูตัวอย่าง'));
    expect(screen.getByText('กำลังดูตัวอย่าง')).toHaveTextContent('กำลังดูตัวอย่าง ร้านชายหาด');
    await userEvent.click(screen.getByRole('button', { name: 'เลิกดูตัวอย่าง ร้านชายหาด' }));
    expect(onPreview).toHaveBeenLastCalledWith(null);
    expect(screen.queryByText('กำลังดูตัวอย่าง')).not.toBeInTheDocument();
    expect(card('ร้านชายหาด')).toHaveFocus();
  });

  it('the preview button keeps focus when it turns into เลิกดูตัวอย่าง', async () => {
    renderShop();
    await openTab('ธีมร้าน');
    button('ร้านชายหาด', 'ดูตัวอย่าง').focus();
    await userEvent.keyboard('{Enter}');
    expect(button('ร้านชายหาด', 'เลิกดูตัวอย่าง')).toHaveFocus();
  });

  it('after a purchase focus goes back to the card, so a second Enter cannot undo it', async () => {
    renderShop({ coins: 300 });
    const pending = deferred<ProfileRes>();
    buy.mockReturnValue(pending.promise);
    await openTab('ของตกแต่ง');
    await userEvent.click(button('กระถางต้นไม้', 'ซื้อ'));
    pending.resolve(answer({ coins: 180, owned: own('decor:plant'), equippedDecor: ['plant'] }));
    await waitFor(() => expect(card('กระถางต้นไม้')).toHaveFocus());
  });

  it('กลับ calls onPreview(null), then onBack', async () => {
    const { calls, onBack, onPreview } = renderShop();
    await userEvent.click(screen.getByRole('button', { name: 'กลับ' }));
    expect(onPreview).toHaveBeenCalledWith(null);
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(calls).toEqual(['preview:null', 'back']);
  });

  it('Esc goes back too', async () => {
    const { calls } = renderShop();
    await userEvent.keyboard('{Escape}');
    expect(calls).toEqual(['preview:null', 'back']);
  });

  it('arrow keys, Home and End move between tabs', async () => {
    renderShop();
    const tab = (name: string) => screen.getByRole('tab', { name });
    tab('วัตถุดิบ').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(tab('อุปกรณ์')).toHaveAttribute('aria-selected', 'true');
    expect(tab('อุปกรณ์')).toHaveFocus();
    expect(screen.getByRole('tabpanel', { name: 'อุปกรณ์' })).toBeInTheDocument();
    await userEvent.keyboard('{End}');
    expect(tab('ธีมร้าน')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(tab('วัตถุดิบ')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(tab('ธีมร้าน')).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{Home}');
    expect(tab('วัตถุดิบ')).toHaveAttribute('aria-selected', 'true');
  });
});
