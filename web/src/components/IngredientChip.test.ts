import { render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import IngredientChip from './IngredientChip.svelte';

describe('IngredientChip', () => {
  it('is labelled with the Thai name for a single item', () => {
    render(IngredientChip, { props: { id: 'banana' } });
    const chip = screen.getByLabelText('กล้วย');
    expect(chip).toHaveTextContent('กล้วย');
    expect(chip).not.toHaveTextContent('×');
  });

  it('shows and announces the count when it is above one', () => {
    render(IngredientChip, { props: { id: 'ice', count: 2 } });
    expect(screen.getByLabelText('น้ำแข็ง ×2')).toBeInTheDocument();
    expect(screen.getByText('×2')).toBeVisible();
  });

  it('colours the dot with the ingredient colour', () => {
    const { container } = render(IngredientChip, { props: { id: 'mango', size: 'sm' } });
    const dot = container.querySelector<HTMLElement>('.dot');
    expect(dot?.style.background).toBe('rgb(248, 161, 63)');
  });
});
