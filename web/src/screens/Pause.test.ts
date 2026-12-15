import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import Pause from './Pause.svelte';

function renderPause() {
  const onResume = vi.fn();
  const onQuit = vi.fn();
  render(Pause, { props: { onResume, onQuit } });
  return { onResume, onQuit };
}

describe('Pause', () => {
  it('is a modal dialog titled พักเกม that warns about losing coins', () => {
    renderPause();
    expect(screen.getByTestId('screen-pause')).toBeInTheDocument();
    const dialog = screen.getByRole('dialog', { name: 'พักเกม' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveTextContent('ออกตอนนี้ เหรียญในด่านนี้จะหายไป');
  });

  it('resumes with เล่นต่อ, which has focus', async () => {
    const { onResume, onQuit } = renderPause();
    await tick();
    const resume = screen.getByRole('button', { name: 'เล่นต่อ' });
    expect(resume).toHaveFocus();
    await userEvent.click(resume);
    expect(onResume).toHaveBeenCalledTimes(1);
    expect(onQuit).not.toHaveBeenCalled();
  });

  it('quits with ออกจากด่าน', async () => {
    const { onResume, onQuit } = renderPause();
    await userEvent.click(screen.getByRole('button', { name: 'ออกจากด่าน' }));
    expect(onQuit).toHaveBeenCalledTimes(1);
    expect(onResume).not.toHaveBeenCalled();
  });

  it('resumes on Escape, once', async () => {
    const { onResume } = renderPause();
    await tick();
    await userEvent.keyboard('{Escape}');
    expect(onResume).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onResume).toHaveBeenCalledTimes(2);
  });
});
