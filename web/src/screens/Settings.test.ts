import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { ERROR_TH, type Profile, type ProfileRes } from '@pun-puan/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeProfile } from '../ui/fixtures';

vi.mock('../lib/api', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../lib/api')>();
  return { ...mod, api: { ...mod.api, updateMe: vi.fn() } };
});
vi.mock('../lib/settings.svelte', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../lib/settings.svelte')>();
  return { ...mod, setLowGraphics: vi.fn(mod.setLowGraphics) };
});

import { ApiFail, api } from '../lib/api';
import { setLowGraphics, settings } from '../lib/settings.svelte';
import Settings from './Settings.svelte';

const updateMe = vi.mocked(api.updateMe);
const start = makeProfile({ name: 'น้องมะม่วง', flag: 'TH', coins: 300 });

function renderSettings(profile: Profile = start) {
  const onProfile = vi.fn();
  const onBack = vi.fn();
  render(Settings, { props: { profile, onProfile, onBack } });
  return { onProfile, onBack };
}

const nameBox = () => screen.getByRole('textbox', { name: 'ชื่อผู้เล่น' });
const saveButton = () => screen.getByRole('button', { name: /^(บันทึก|กำลังบันทึก…)$/ });
const lowSwitch = () => screen.getByRole('switch', { name: 'กราฟิกแบบประหยัด' });
const answer = (p: Partial<Profile>): ProfileRes => ({ profile: { ...start, ...p } });

async function pickCountry(query: string, name: string) {
  const search = screen.getByRole('combobox', { name: 'ประเทศ' });
  await userEvent.clear(search);
  await userEvent.type(search, query);
  await userEvent.click(screen.getByRole('option', { name }));
}

beforeEach(() => {
  updateMe.mockReset();
  vi.mocked(setLowGraphics).mockClear();
  settings.lowGraphics = false;
  localStorage.clear();
});

describe('Settings', () => {
  it('is prefilled from the profile, with บันทึก disabled while nothing changed', () => {
    renderSettings(makeProfile({ name: 'Ken', flag: 'JP' }));
    expect(screen.getByTestId('screen-settings')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'ตั้งค่า' })).toBeInTheDocument();
    expect(nameBox()).toHaveValue('Ken');
    expect(screen.getByRole('option', { name: 'ญี่ปุ่น' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('button', { name: 'บันทึก' })).toBeDisabled();
  });

  it('turns low graphics on and off with the switch', async () => {
    renderSettings();
    expect(lowSwitch()).toHaveAttribute('aria-checked', 'false');
    expect(lowSwitch()).toHaveAccessibleDescription('ปิดเงาและลดรายละเอียด เหมาะกับเครื่องที่ช้า');
    await userEvent.click(lowSwitch());
    expect(setLowGraphics).toHaveBeenCalledWith(true);
    expect(settings.lowGraphics).toBe(true);
    expect(lowSwitch()).toHaveAttribute('aria-checked', 'true');
    await userEvent.click(lowSwitch());
    expect(setLowGraphics).toHaveBeenLastCalledWith(false);
    expect(settings.lowGraphics).toBe(false);
    expect(lowSwitch()).toHaveAttribute('aria-checked', 'false');
  });

  it('works the switch from the keyboard', async () => {
    renderSettings();
    lowSwitch().focus();
    await userEvent.keyboard(' ');
    expect(settings.lowGraphics).toBe(true);
    await userEvent.keyboard('{Enter}');
    expect(settings.lowGraphics).toBe(false);
  });

  it('sends only the flag when only the country changed', async () => {
    updateMe.mockResolvedValue(answer({ flag: 'JP' }));
    const { onProfile } = renderSettings();
    await pickCountry('ญี่', 'ญี่ปุ่น');
    await userEvent.click(screen.getByRole('button', { name: 'บันทึก' }));
    expect(updateMe).toHaveBeenCalledTimes(1);
    expect(updateMe).toHaveBeenCalledWith({ flag: 'JP' });
    await vi.waitFor(() => expect(onProfile).toHaveBeenCalledWith({ ...start, flag: 'JP' }));
    expect(await screen.findByText('บันทึกแล้ว')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'บันทึก' })).toBeDisabled();
  });

  it('sends only the trimmed name when only the name changed', async () => {
    updateMe.mockResolvedValue(answer({ name: 'ส้มโอ' }));
    renderSettings();
    await userEvent.clear(nameBox());
    await userEvent.type(nameBox(), ' ส้มโอ {Enter}');
    expect(updateMe).toHaveBeenCalledWith({ name: 'ส้มโอ' });
    expect(await screen.findByText('บันทึกแล้ว')).toBeInTheDocument();
  });

  it('sends both when both changed', async () => {
    updateMe.mockResolvedValue(answer({ name: 'ส้มโอ', flag: 'LA' }));
    renderSettings();
    await userEvent.clear(nameBox());
    await userEvent.type(nameBox(), 'ส้มโอ');
    await pickCountry('ลาว', 'ลาว');
    await userEvent.click(screen.getByRole('button', { name: 'บันทึก' }));
    expect(updateMe).toHaveBeenCalledWith({ name: 'ส้มโอ', flag: 'LA' });
  });

  it('disables บันทึก for an invalid name', async () => {
    renderSettings();
    await userEvent.clear(nameBox());
    expect(screen.getByRole('button', { name: 'บันทึก' })).toBeDisabled();
    await userEvent.type(nameBox(), 'ก'.repeat(17));
    expect(screen.getByRole('button', { name: 'บันทึก' })).toBeDisabled();
    expect(nameBox()).toHaveAccessibleDescription(ERROR_TH.bad_name);
    await userEvent.clear(nameBox());
    await userEvent.type(nameBox(), 'ส้มโอ');
    expect(screen.getByRole('button', { name: 'บันทึก' })).toBeEnabled();
  });

  it('treats a name that only gained spaces as unchanged', async () => {
    renderSettings();
    await userEvent.type(nameBox(), '   ');
    expect(screen.getByRole('button', { name: 'บันทึก' })).toBeDisabled();
  });

  it('shows กำลังบันทึก… while saving and the server message inline on failure', async () => {
    let reject!: (e: unknown) => void;
    updateMe.mockReturnValue(new Promise((_, r) => { reject = r; }));
    const { onProfile } = renderSettings();
    await pickCountry('ลาว', 'ลาว');
    await userEvent.click(saveButton());
    expect(saveButton()).toHaveTextContent('กำลังบันทึก…');
    expect(saveButton()).toBeDisabled();
    reject(new ApiFail(401, 'unauthorized', ERROR_TH.unauthorized));
    expect(await screen.findByRole('alert')).toHaveTextContent(ERROR_TH.unauthorized);
    expect(screen.getByRole('button', { name: 'บันทึก' })).toBeEnabled();
    expect(screen.queryByText('บันทึกแล้ว')).not.toBeInTheDocument();
    expect(onProfile).not.toHaveBeenCalled();
  });

  it('drops บันทึกแล้ว once you edit again', async () => {
    updateMe.mockResolvedValue(answer({ flag: 'JP' }));
    renderSettings();
    await pickCountry('ญี่', 'ญี่ปุ่น');
    await userEvent.click(screen.getByRole('button', { name: 'บันทึก' }));
    await screen.findByText('บันทึกแล้ว');
    await userEvent.type(nameBox(), 'จ้า');
    expect(screen.queryByText('บันทึกแล้ว')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'บันทึก' })).toBeEnabled();
  });

  it('goes back with กลับ', async () => {
    const { onBack } = renderSettings();
    await userEvent.click(screen.getByRole('button', { name: 'กลับ' }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
