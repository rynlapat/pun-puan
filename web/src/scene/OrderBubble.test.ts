import type { Customer } from '@pun-puan/shared';
import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

vi.mock('./mix', async (importOriginal) => {
  const mod = await importOriginal<typeof import('./mix')>();
  return { ...mod, orderChips: vi.fn(mod.orderChips) };
});

import { orderChips } from './mix';
import OrderBubble from './OrderBubble.svelte';

const office: Customer = {
  id: 2, seat: 1, rank: 'office', order: ['mango', 'mango', 'ice'],
  arrivedAtMs: 0, patienceMs: 22_000, leftMs: 13_200,
  phase: 'waiting', mood: null, leaveAtMs: null, paid: 0, look: 0.3,
};

describe('OrderBubble', () => {
  it('is a serve button with one chip per distinct item, the rank name and a patience ring', async () => {
    const onServe = vi.fn();
    render(OrderBubble, { props: { customer: office, seatKey: 's', interactive: true, reducedMotion: false, onServe } });
    const button = screen.getByTestId('order-2');
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAccessibleName('เสิร์ฟให้พนักงานออฟฟิศ');
    expect(button).toHaveTextContent('พนักงานออฟฟิศ');
    expect(screen.getByLabelText('มะม่วง ×2')).toBeInTheDocument();
    expect(screen.getByLabelText('น้ำแข็ง')).toBeInTheDocument();
    expect(button.querySelectorAll('.chip')).toHaveLength(2);
    expect(button.querySelector('.ring')).toHaveClass('ok');
    await userEvent.click(button);
    expect(onServe).toHaveBeenCalledExactlyOnceWith(2);
  });

  it('counts the chips once per order, not on every frame the customer object is replaced', async () => {
    const chips = vi.mocked(orderChips);
    chips.mockClear();
    const props = { interactive: true, reducedMotion: false };
    const { rerender, container } = render(OrderBubble, { props: { customer: office, ...props } });
    expect(chips).toHaveBeenCalledTimes(1);
    for (let leftMs = 13_000; leftMs > 12_000; leftMs -= 100) {
      await rerender({ customer: { ...office, leftMs }, ...props });
    }
    expect(chips).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('มะม่วง ×2')).toBeInTheDocument();
    expect(container.querySelector('.ring')).toHaveClass('ok');

    await rerender({ customer: { ...office, order: ['banana', 'milk'] }, ...props });
    expect(chips).toHaveBeenCalledTimes(2);
    expect(screen.getByLabelText('กล้วย')).toBeInTheDocument();
    expect(screen.queryByLabelText('มะม่วง ×2')).toBeNull();
  });

  it('turns the ring yellow above 25 % and red below', () => {
    const { rerender, container } = render(OrderBubble, {
      props: { customer: { ...office, leftMs: 6_600 }, interactive: true, reducedMotion: false },
    });
    expect(container.querySelector('.ring')).toHaveClass('warn');
    rerender({ customer: { ...office, leftMs: 2_200 }, interactive: true, reducedMotion: false });
    expect(container.querySelector('.ring')).toHaveClass('low');
  });

  it('cannot be used when the stage is not interactive', async () => {
    const onServe = vi.fn();
    render(OrderBubble, { props: { customer: office, interactive: false, reducedMotion: false, onServe } });
    const button = screen.getByTestId('order-2');
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onServe).not.toHaveBeenCalled();
  });

  it('shows the coins earned when a served customer leaves, with no serve button', () => {
    render(OrderBubble, {
      props: {
        customer: { ...office, phase: 'leaving', mood: 'served', paid: 24, leaveAtMs: 99_999 },
        interactive: true, reducedMotion: true,
      },
    });
    expect(screen.queryByTestId('order-2')).toBeNull();
    expect(screen.getByText('+24')).toBeInTheDocument();
  });

  it('shows nothing to click for a customer who timed out', () => {
    const { container } = render(OrderBubble, {
      props: {
        customer: { ...office, phase: 'leaving', mood: 'timeout', leftMs: 0, leaveAtMs: 99_999 },
        interactive: true, reducedMotion: false,
      },
    });
    expect(container.querySelector('button')).toBeNull();
    expect(container).not.toHaveTextContent('+');
  });
});
