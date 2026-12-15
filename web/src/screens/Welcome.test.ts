import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { ERROR_TH, type NewPlayerRes } from '@pun-puan/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeProfile } from '../ui/fixtures';

vi.mock('../lib/api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../lib/api')>();
  return { ...mod, api: { ...mod.api, createPlayer: vi.fn() } };
});

import { ApiFail, api } from '../lib/api';
import Welcome from './Welcome.svelte';

const createPlayer = vi.mocked(api.createPlayer);
const response: NewPlayerRes = {
  playerId: 'p-1',
  token: 'a'.repeat(64),
  profile: makeProfile({ playerId: 'p-1', name: 'มะม่วง', flag: 'JP' }),
};

function renderWelcome(notice?: string | null) {
  const onDone = vi.fn();
  render(Welcome, { props: { notice, onDone } });
  return { onDone };
}

const nameBox = () => screen.getByRole('textbox', { name: 'ชื่อผู้เล่น' });
const openButton = () => screen.getByRole('button', { name: /เปิดร้าน!|กำลังเปิดร้าน…/ });

beforeEach(() => {
  createPlayer.mockReset();
  localStorage.clear();
});

describe('Welcome', () => {
  it('shows the title, tagline and both fields', () => {
    renderWelcome();
    expect(screen.getByTestId('screen-welcome')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'ปั่นป่วน!' })).toBeInTheDocument();
    expect(screen.getByText('ร้านน้ำปั่นที่วุ่นที่สุดในซอย')).toBeInTheDocument();
    expect(nameBox()).toHaveAttribute('placeholder', 'เช่น น้องมะม่วง');
    expect(nameBox()).toHaveAccessibleDescription(/ไม่เกิน 16 ตัวอักษร/);
    expect(screen.getByRole('combobox', { name: 'ประเทศของคุณ' })).toBeInTheDocument();
  });

  it('puts the cursor in the name field', () => {
    renderWelcome();
    expect(nameBox()).toHaveFocus();
  });

  it('keeps เปิดร้าน! disabled until the name is valid', async () => {
    renderWelcome();
    expect(screen.getByRole('button', { name: 'เปิดร้าน!' })).toBeDisabled();
    await userEvent.type(nameBox(), '   ');
    expect(screen.getByRole('button', { name: 'เปิดร้าน!' })).toBeDisabled();
    await userEvent.clear(nameBox());
    await userEvent.type(nameBox(), 'มะม่วง');
    expect(screen.getByRole('button', { name: 'เปิดร้าน!' })).toBeEnabled();
  });

  it('explains a name that is too long and keeps the button disabled', async () => {
    renderWelcome();
    await userEvent.type(nameBox(), 'ก'.repeat(17));
    expect(screen.getByRole('button', { name: 'เปิดร้าน!' })).toBeDisabled();
    expect(nameBox()).toHaveAttribute('aria-invalid', 'true');
    expect(nameBox()).toHaveAccessibleDescription(ERROR_TH.bad_name);
  });

  it('explains a name with a bidi override with the same message and keeps the button disabled', async () => {
    renderWelcome();
    await userEvent.type(nameBox(), '\u202Eabc 123');
    expect(screen.getByRole('button', { name: 'เปิดร้าน!' })).toBeDisabled();
    expect(nameBox()).toHaveAttribute('aria-invalid', 'true');
    expect(nameBox()).toHaveAccessibleDescription(ERROR_TH.bad_name);
  });

  it('starts with Thailand selected', () => {
    renderWelcome();
    expect(screen.getByRole('option', { name: 'ไทย' })).toHaveAttribute('aria-selected', 'true');
  });

  it('creates the player with the chosen country and hands the response back', async () => {
    createPlayer.mockResolvedValue(response);
    const { onDone } = renderWelcome();
    await userEvent.type(nameBox(), 'มะม่วง');
    await userEvent.type(screen.getByRole('combobox', { name: 'ประเทศของคุณ' }), 'ญี่');
    await userEvent.click(screen.getByRole('option', { name: 'ญี่ปุ่น' }));
    expect(screen.getByRole('option', { name: 'ญี่ปุ่น' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'เปิดร้าน!' }));
    expect(createPlayer).toHaveBeenCalledTimes(1);
    expect(createPlayer).toHaveBeenCalledWith({ name: 'มะม่วง', flag: 'JP' });
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledWith(response));
  });

  it('sends the trimmed name and submits with Enter from the name field', async () => {
    createPlayer.mockResolvedValue(response);
    const { onDone } = renderWelcome();
    await userEvent.type(nameBox(), '  มะม่วง  {Enter}');
    expect(createPlayer).toHaveBeenCalledWith({ name: 'มะม่วง', flag: 'TH' });
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
  });

  it('does not submit when Enter picks a country in the search box', async () => {
    renderWelcome();
    await userEvent.type(nameBox(), 'มะม่วง');
    await userEvent.type(screen.getByRole('combobox', { name: 'ประเทศของคุณ' }), 'ลาว{Enter}');
    expect(createPlayer).not.toHaveBeenCalled();
    expect(screen.getByRole('option', { name: 'ลาว' })).toHaveAttribute('aria-selected', 'true');
  });

  it('shows กำลังเปิดร้าน… and blocks a second submit while waiting', async () => {
    let resolve!: (r: NewPlayerRes) => void;
    createPlayer.mockReturnValue(new Promise((r) => { resolve = r; }));
    const { onDone } = renderWelcome();
    await userEvent.type(nameBox(), 'มะม่วง');
    await userEvent.click(openButton());
    expect(openButton()).toHaveTextContent('กำลังเปิดร้าน…');
    expect(openButton()).toBeDisabled();
    await userEvent.type(nameBox(), '{Enter}');
    expect(createPlayer).toHaveBeenCalledTimes(1);
    resolve(response);
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledWith(response));
  });

  it('shows the server message under the button when creating fails', async () => {
    createPlayer.mockRejectedValue(new ApiFail(400, 'bad_flag', ERROR_TH.bad_flag));
    const { onDone } = renderWelcome();
    await userEvent.type(nameBox(), 'มะม่วง');
    await userEvent.click(screen.getByRole('button', { name: 'เปิดร้าน!' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(ERROR_TH.bad_flag);
    expect(screen.getByRole('button', { name: 'เปิดร้าน!' })).toBeEnabled();
    expect(onDone).not.toHaveBeenCalled();
  });

  it('shows a network failure the same way', async () => {
    createPlayer.mockRejectedValue(new ApiFail(0, 'network', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้'));
    renderWelcome();
    await userEvent.type(nameBox(), 'มะม่วง{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent('เชื่อมต่อเซิร์ฟเวอร์ไม่ได้');
  });

  it('shows the notice when there is one', () => {
    renderWelcome('ไม่พบข้อมูลผู้เล่นเดิม เริ่มใหม่ได้เลย');
    expect(screen.getByText('ไม่พบข้อมูลผู้เล่นเดิม เริ่มใหม่ได้เลย')).toBeInTheDocument();
  });

  it('has no notice banner without a notice', () => {
    renderWelcome(null);
    expect(screen.queryByTestId('welcome-notice')).not.toBeInTheDocument();
  });
});
