import { fireEvent, render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { motion, settings } from '../lib/settings.svelte';
import Button from './Button.svelte';
import CoinBadge from './CoinBadge.svelte';
import Modal from './Modal.svelte';
import Panel from './Panel.svelte';
import ProgressBar from './ProgressBar.svelte';
import Stars from './Stars.svelte';
import { textSnippet } from './testing';

afterEach(() => {
  motion.reduced = false;
  settings.lowGraphics = false;
});

describe('Button', () => {
  it('is a type="button" named by its children and calls onclick', async () => {
    const onclick = vi.fn();
    render(Button, { props: { children: textSnippet('เล่นต่อ'), onclick } });
    const btn = screen.getByRole('button', { name: 'เล่นต่อ' });
    expect(btn).toHaveAttribute('type', 'button');
    await userEvent.click(btn);
    expect(onclick).toHaveBeenCalledTimes(1);
  });

  it('does nothing when disabled', async () => {
    const onclick = vi.fn();
    render(Button, { props: { children: textSnippet('ซื้อ'), disabled: true, onclick } });
    const btn = screen.getByRole('button', { name: 'ซื้อ' });
    expect(btn).toBeDisabled();
    await userEvent.click(btn);
    expect(onclick).not.toHaveBeenCalled();
  });

  it('uses ariaLabel as the name, supports submit and pressed', () => {
    render(Button, { props: { children: textSnippet('พัก'), ariaLabel: 'พักเกม', type: 'submit', pressed: true } });
    const btn = screen.getByRole('button', { name: 'พักเกม' });
    expect(btn).toHaveAttribute('type', 'submit');
    expect(btn).toHaveAttribute('aria-pressed', 'true');
  });

  it('has no aria-pressed unless pressed is given', () => {
    render(Button, { props: { children: textSnippet('กลับ'), variant: 'ghost', size: 'sm' } });
    expect(screen.getByRole('button', { name: 'กลับ' })).not.toHaveAttribute('aria-pressed');
  });

  it('drops the press scale under reduced motion', () => {
    motion.reduced = true;
    render(Button, { props: { children: textSnippet('ปั่น') } });
    expect(screen.getByRole('button', { name: 'ปั่น' })).toHaveClass('still');
  });
});

describe('Panel', () => {
  it('renders its title as a heading that names the panel', () => {
    render(Panel, { props: { title: 'ร้านค้า', children: textSnippet('เนื้อหา') } });
    expect(screen.getByRole('region', { name: 'ร้านค้า' })).toHaveTextContent('เนื้อหา');
    expect(screen.getByRole('heading', { name: 'ร้านค้า' })).toBeInTheDocument();
  });

  it('turns the glass solid in low-graphics mode', () => {
    settings.lowGraphics = true;
    const { container } = render(Panel, { props: { children: textSnippet('x'), class: 'extra' } });
    const panel = container.querySelector('.panel');
    expect(panel).toHaveClass('solid');
    expect(panel).toHaveClass('extra');
  });
});

describe('Modal', () => {
  it('is a labelled modal dialog that focuses its first control', async () => {
    render(Modal, { props: { title: 'พักเกม', children: textSnippet('<button>ตกลง</button>') } });
    const dialog = screen.getByRole('dialog', { name: 'พักเกม' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    await tick();
    expect(screen.getByRole('button', { name: 'ตกลง' })).toHaveFocus();
  });

  it('calls onClose on Escape from inside the dialog', async () => {
    const onClose = vi.fn();
    render(Modal, { props: { title: 'พักเกม', children: textSnippet('<button>ตกลง</button>'), onClose } });
    await tick();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose on Escape pressed while focus is outside', () => {
    const onClose = vi.fn();
    render(Modal, { props: { title: 'พักเกม', children: textSnippet('ข้อความ'), onClose } });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('ignores the auto-repeat of a held Esc, inside and outside the dialog, but still swallows it', async () => {
    const onClose = vi.fn();
    const outside = vi.fn();
    window.addEventListener('keydown', outside);
    try {
      render(Modal, { props: { title: 'พักเกม', children: textSnippet('<button>ตกลง</button>'), onClose } });
      await tick();
      const ok = screen.getByRole('button', { name: 'ตกลง' });
      expect(await fireEvent.keyDown(ok, { key: 'Escape', repeat: true })).toBe(false);
      expect(outside).not.toHaveBeenCalled();
      expect(await fireEvent.keyDown(window, { key: 'Escape', repeat: true })).toBe(false);
      expect(onClose).not.toHaveBeenCalled();
      await userEvent.keyboard('{Escape>4/}');
      expect(onClose).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener('keydown', outside);
    }
  });

  it('keeps Tab inside the dialog', async () => {
    render(Modal, {
      props: { title: 'ถาม', children: textSnippet('<span><button>หนึ่ง</button><button>สอง</button></span>') },
    });
    await tick();
    const one = screen.getByRole('button', { name: 'หนึ่ง' });
    const two = screen.getByRole('button', { name: 'สอง' });
    expect(one).toHaveFocus();
    await userEvent.tab();
    expect(two).toHaveFocus();
    await userEvent.tab();
    expect(one).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(two).toHaveFocus();
  });
});

describe('CoinBadge', () => {
  it('announces the raw value and shows it grouped', () => {
    render(CoinBadge, { props: { value: 1250 } });
    expect(screen.getByLabelText('1250 เหรียญ')).toHaveTextContent('1,250');
  });

  it('shows an optional label', () => {
    render(CoinBadge, { props: { value: 300, label: 'ราคา' } });
    expect(screen.getByText('ราคา')).toBeVisible();
    expect(screen.getByLabelText('300 เหรียญ')).toBeInTheDocument();
  });
});

describe('Stars', () => {
  it('draws three stars and fills `count` of them', () => {
    const { container } = render(Stars, { props: { count: 2 } });
    expect(screen.getByRole('img', { name: '2 ดาว' })).toBeInTheDocument();
    expect(container.querySelectorAll('.star')).toHaveLength(3);
    expect(container.querySelectorAll('.star.on')).toHaveLength(2);
  });

  it('pops the large stars in unless motion is reduced', () => {
    const big = render(Stars, { props: { count: 3, size: 'lg' } });
    expect(big.getByRole('img', { name: '3 ดาว' })).toHaveClass('pop');
    big.unmount();
    motion.reduced = true;
    render(Stars, { props: { count: 3, size: 'lg' } });
    expect(screen.getByRole('img', { name: '3 ดาว' })).not.toHaveClass('pop');
  });
});

describe('ProgressBar', () => {
  it('exposes value, max and its label, and draws one mark per target', () => {
    const { container } = render(ProgressBar, { props: { value: 70, max: 85, marks: [45, 65, 85], label: 'เหรียญ' } });
    const bar = screen.getByRole('progressbar', { name: 'เหรียญ' });
    expect(bar).toHaveAttribute('aria-valuenow', '70');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '85');
    expect(container.querySelectorAll('.mark')).toHaveLength(3);
    expect(container.querySelectorAll('.mark.reached')).toHaveLength(2);
  });

  it('clamps the value into 0..max', () => {
    const { container } = render(ProgressBar, { props: { value: 120, max: 85 } });
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '85');
    expect(container.querySelector<HTMLElement>('.fill')?.style.width).toBe('100%');
  });
});
