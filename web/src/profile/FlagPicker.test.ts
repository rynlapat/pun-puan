import { fireEvent, render, screen, within } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import FlagPicker from './FlagPicker.svelte';
import { searchCountries } from './countries';

function renderPicker(props: { value?: string; label?: string; disabled?: boolean } = {}) {
  const onChange = vi.fn();
  const utils = render(FlagPicker, { props: { value: 'TH', onChange, ...props } });
  const search = screen.getByRole('combobox');
  const list = screen.getByRole('listbox');
  return { ...utils, onChange, search, list };
}

const selected = (list: HTMLElement) =>
  within(list).getAllByRole('option').filter((o) => o.getAttribute('aria-selected') === 'true');
const activeOption = (search: HTMLElement) => {
  const id = search.getAttribute('aria-activedescendant');
  return id ? document.getElementById(id) : null;
};

describe('FlagPicker', () => {
  it('has a labelled search box and a listbox of all 249 countries, Thailand first', () => {
    const { search, list } = renderPicker({ label: 'ประเทศของคุณ' });
    expect(search).toHaveAccessibleName('ประเทศของคุณ');
    expect(search).toHaveAttribute('placeholder', 'ค้นหาประเทศ');
    expect(search).toHaveAttribute('aria-controls', list.id);
    expect(search).toHaveAttribute('aria-expanded', 'true');
    expect(list).toHaveAccessibleName('ประเทศของคุณ');
    const options = within(list).getAllByRole('option');
    expect(options).toHaveLength(249);
    expect(options[0]).toHaveTextContent('🇹🇭 ไทย');
    expect(options[0].querySelector('span.flag')).toHaveTextContent('🇹🇭');
  });

  it('names each option by its Thai name and marks only the current value as selected', () => {
    const { list } = renderPicker({ value: 'JP' });
    expect(screen.getByRole('option', { name: 'ญี่ปุ่น' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('option', { name: 'ไทย' })).toHaveAttribute('aria-selected', 'false');
    expect(selected(list)).toHaveLength(1);
  });

  it('shows the chosen country next to the label', () => {
    renderPicker({ value: 'JP', label: 'ประเทศ' });
    expect(screen.getByTestId('flag-current')).toHaveTextContent('🇯🇵 ญี่ปุ่น');
  });

  it('follows a new value from the parent', async () => {
    const { list, rerender } = renderPicker({ value: 'TH' });
    await rerender({ value: 'LA' });
    expect(selected(list).map((o) => o.textContent?.trim())).toEqual(['🇱🇦 ลาว']);
    expect(screen.getByTestId('flag-current')).toHaveTextContent('ลาว');
  });

  it('filters by Thai name or code and announces how many were found', async () => {
    const { search, list } = renderPicker();
    await userEvent.type(search, 'ญี่');
    const names = within(list).getAllByRole('option').map((o) => o.textContent?.trim());
    expect(names).toContain('🇯🇵 ญี่ปุ่น');
    expect(names).toHaveLength(searchCountries('ญี่').length);
    expect(screen.getByRole('status')).toHaveTextContent(`พบ ${searchCountries('ญี่').length} ประเทศ`);

    await userEvent.clear(search);
    await userEvent.type(search, 'jp');
    expect(within(list).getAllByRole('option').map((o) => o.textContent?.trim())).toContain('🇯🇵 ญี่ปุ่น');
  });

  it('says so when nothing matches', async () => {
    const { search, list } = renderPicker();
    await userEvent.type(search, 'ไม่มีประเทศนี้');
    expect(within(list).queryAllByRole('option')).toHaveLength(0);
    expect(screen.getAllByText('ไม่พบประเทศที่ค้นหา').length).toBeGreaterThan(0);
    expect(search).not.toHaveAttribute('aria-activedescendant');
  });

  it('picks a country on click', async () => {
    const { search, onChange } = renderPicker();
    await userEvent.type(search, 'ญี่');
    await userEvent.click(screen.getByRole('option', { name: 'ญี่ปุ่น' }));
    expect(onChange).toHaveBeenCalledWith('JP');
  });

  it('moves through the list with the arrow keys and picks with Enter', async () => {
    const { search, onChange } = renderPicker({ value: 'TH' });
    search.focus();
    expect(activeOption(search)).toHaveTextContent('ไทย');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    const third = screen.getAllByRole('option')[2];
    expect(activeOption(search)).toBe(third);
    await userEvent.keyboard('{ArrowUp}');
    expect(activeOption(search)).toBe(screen.getAllByRole('option')[1]);
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(screen.getAllByRole('option')[1].dataset.code);
  });

  it('picks the top match with Enter after typing', async () => {
    const { search, onChange } = renderPicker();
    await userEvent.type(search, 'ญี่ปุ่น{Enter}');
    expect(onChange).toHaveBeenCalledWith('JP');
  });

  it('never lets Enter submit the surrounding form', async () => {
    const { search } = renderPicker();
    expect(await fireEvent.keyDown(search, { key: 'Enter' })).toBe(false);
  });

  it('highlights the exact name even when another name containing it sorts first', async () => {
    const { search, onChange } = renderPicker();
    await userEvent.type(search, 'ลาว');
    expect(within(screen.getByRole('listbox')).getAllByRole('option')).toHaveLength(2);
    expect(activeOption(search)).toHaveTextContent('ลาว');
    expect(activeOption(search)).not.toHaveTextContent('มาลาวี');
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledWith('LA');
  });

  it('clears the search with Escape', async () => {
    const { search, list } = renderPicker();
    await userEvent.type(search, 'ญี่');
    await userEvent.keyboard('{Escape}');
    expect(search).toHaveValue('');
    expect(within(list).getAllByRole('option')).toHaveLength(249);
  });

  it('ignores input while disabled', async () => {
    const { search, onChange } = renderPicker({ disabled: true });
    expect(search).toBeDisabled();
    await userEvent.click(screen.getAllByRole('option')[3]);
    expect(onChange).not.toHaveBeenCalled();
  });
});
