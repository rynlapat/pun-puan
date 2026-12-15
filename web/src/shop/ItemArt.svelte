<script module lang="ts">
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const at = (cx: number, cy: number, r: number, deg: number): [number, number] =>
    [cx + r * Math.cos(rad(deg)), cy + r * Math.sin(rad(deg))];

  function star(cx: number, cy: number, outer: number, inner: number, n = 5): string {
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const [x, y] = at(cx, cy, i % 2 ? inner : outer, -90 + (i * 180) / n);
      d += `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`;
    }
    return `${d}Z`;
  }

  const MELON_SEEDS = [[35, 14], [65, 14], [90, 14], [115, 14], [145, 14], [60, 7], [120, 7]].map(([deg, r]) => {
    const [x, y] = at(32, 22, r, deg);
    return { x, y, a: deg - 90 };
  });
  const PINE_EYES: [number, number][] = [[27, 32], [37, 32], [22, 39], [32, 39], [42, 39], [27, 46], [37, 46], [26, 53], [38, 53]];
  const KIWI = Array.from({ length: 12 }, (_, k) => k * 30);
  const DRAGON_SEEDS: [number, number, number][] = [
    [26, 22, 20], [32, 20, -30], [38, 23, 40], [23, 29, -10], [29, 27, 60], [35, 28, -50], [41, 30, 10],
    [25, 35, 45], [31, 33, -20], [37, 35, 70], [43, 37, -40], [22, 41, 15], [28, 40, -60], [34, 41, 30],
    [40, 42, -15], [26, 47, 50], [32, 47, -35], [38, 47, 20], [29, 51, -10], [35, 51, 40],
  ];
  const PASSION_SEEDS: [number, number][] = [[26, 29], [34, 27], [40, 33], [37, 41], [29, 42], [23, 36], [32, 35], [43, 39], [21, 30], [34, 47]];
  const NEON_WINDOWS: [number, number][] = [[12, 15], [16, 15], [12, 20], [24, 12], [28, 12], [24, 17], [28, 22], [33, 16], [33, 21]];
  const DRAGON_BRACTS: [number, number, number][] = [[12, 18, -40], [52, 18, 40], [9, 40, -80], [55, 40, 80], [32, 8, 0]];
  const MENU_ROWS: { c: string; y: number }[] = [{ c: '#F4D35E', y: 26 }, { c: '#E63946', y: 31.5 }, { c: '#F8A13F', y: 37 }];
  const BUNTING_X = [48, 57, 66, 75, 84, 93];
  const SAND_SPECKS: [number, number][] = [[10, 60], [30, 70], [52, 63], [74, 74], [96, 66]];
</script>

<script lang="ts">
  import type { ItemId } from '@pun-puan/shared';
  import { settings } from '../lib/settings.svelte';
  import { SKIN_SCENE, SKIN_STYLES } from '../scene/skins';

  interface Props { id: ItemId }
  let { id }: Props = $props();

  const wide = $derived(id.startsWith('skin:'));
</script>

<svg class="art" class:wide class:flat={settings.lowGraphics} viewBox={wide ? '0 0 108 80' : '0 0 64 64'} aria-hidden="true" focusable="false">
  {#snippet blender(drink: string)}
    <path d="M19 12H45L41.5 40H22.5Z" fill="#E3F4FF" stroke="#9CC9E8" stroke-width="2" stroke-linejoin="round" />
    <path d="M20.9 25H43.1L41.5 40H22.5Z" fill={drink} />
    <path d="M21.5 25.5H42.5" stroke="#fff" stroke-width="1.4" opacity="0.65" />
    <path d="M25 16L24 36" stroke="#fff" stroke-width="2.4" opacity="0.8" stroke-linecap="round" />
    <rect x="17" y="7" width="30" height="7" rx="3.5" fill="#2B2D42" />
    <rect x="29" y="3.5" width="6" height="4.5" rx="1.5" fill="#2B2D42" />
    <path d="M17 40H47L49 54Q49.4 58 45.5 58H18.5Q14.6 58 15 54Z" fill="#5C5F7A" />
    <circle cx="32" cy="49" r="3.6" fill="#3DDC97" />
  {/snippet}
  {#snippet bolt(x: number, y: number, s: number)}
    <path transform="translate({x} {y}) scale({s})" d="M9 0L0 17H6.5L2 32L15 12H8.5L13 0Z" fill="#FFD23F" stroke="#C47F00" stroke-width="1.8" stroke-linejoin="round" />
  {/snippet}
  {#snippet bell()}
    <rect x="9" y="46" width="46" height="8" rx="4" fill="#5C5F7A" />
    <path d="M13 47C13 32 21 24 32 24C43 24 51 32 51 47Z" fill="#F5B700" />
    <path d="M37 25C45.5 27.5 51 35.5 51 47H45C45 37 42 30 37 25Z" fill="#D99A00" opacity="0.55" />
    <path d="M19.5 41C19.5 35 23 30 27.5 28" stroke="#FFF0B3" stroke-width="3" fill="none" stroke-linecap="round" />
    <rect x="29.5" y="17" width="5" height="8" rx="1.5" fill="#5C5F7A" />
    <rect x="25" y="13" width="14" height="5" rx="2.5" fill="#2B2D42" />
    <path d="M53 27L58 22M55 34L61 33" stroke="#FFB627" stroke-width="2.6" stroke-linecap="round" />
  {/snippet}

  {#if id === 'ing:blueberry'}
    <path d="M37 13C41 6 50 5 55 8C52 14 44 17 37 13Z" fill="#5BAE4C" />
    <path d="M38 12.5C43 11 48 10 53 8.8" stroke="#3F8B3A" stroke-width="1.2" fill="none" stroke-linecap="round" />
    <circle cx="33" cy="25" r="12" fill="#5A6DE0" />
    <circle cx="21" cy="41" r="13" fill="#4C5FD5" />
    <circle cx="44" cy="42" r="12" fill="#3F51C4" />
    <path d={star(33, 18.5, 3.6, 1.5)} fill="#26307A" />
    <path d={star(20.5, 34, 3.8, 1.6)} fill="#26307A" />
    <path d={star(44.5, 35.5, 3.6, 1.5)} fill="#202A6E" />
    <ellipse cx="27" cy="24" rx="2.4" ry="3.6" fill="#fff" opacity="0.45" transform="rotate(25 27 24)" />
    <ellipse cx="14" cy="40" rx="2.4" ry="3.8" fill="#fff" opacity="0.4" transform="rotate(25 14 40)" />
    <ellipse cx="38" cy="42" rx="2.2" ry="3.4" fill="#fff" opacity="0.32" transform="rotate(25 38 42)" />
  {:else if id === 'ing:watermelon'}
    <g transform="rotate(-10 32 34)">
      <path d="M4 22A28 28 0 0 0 60 22Z" fill="#3F9B4F" />
      <path d="M7 22A25 25 0 0 0 57 22Z" fill="#DDF3C4" />
      <path d="M9.5 22A22.5 22.5 0 0 0 54.5 22Z" fill="#F25C6E" />
      <path d="M11 22.6H53" stroke="#FF9AA6" stroke-width="2" stroke-linecap="round" />
      {#each MELON_SEEDS as s, i (i)}
        <ellipse cx={s.x} cy={s.y} rx="1.3" ry="2.3" fill="#2B2D42" transform="rotate({s.a} {s.x} {s.y})" />
      {/each}
    </g>
  {:else if id === 'ing:pineapple'}
    <path d="M32 27C27 19 26 11 29 3C34 10 35 19 32 27Z" fill="#3F9B4F" />
    <path d="M31 27C24 22 19 15 18 7C25 11 29 18 31 27Z" fill="#4FAE5C" />
    <path d="M33 27C40 22 45 15 46 7C39 11 35 18 33 27Z" fill="#4FAE5C" />
    <path d="M30 28C22 27 16 23 12 17C20 17 26 21 30 28Z" fill="#2F8A43" />
    <path d="M34 28C42 27 48 23 52 17C44 17 38 21 34 28Z" fill="#2F8A43" />
    <ellipse cx="32" cy="42" rx="14.5" ry="16.5" fill="#FFD23F" />
    <path d="M21 51C25 56 29 58.5 32 58.5C40 58.5 46.5 51.5 46.5 42C44.5 50 37 55 29 53.5C26 53 23 52 21 51Z" fill="#EDAA22" opacity="0.6" />
    {#each PINE_EYES as [x, y], i (i)}
      <path d="M{x - 2.6} {y - 1.4}L{x} {y + 1.4}L{x + 2.6} {y - 1.4}" stroke="#C98A1E" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round" />
    {/each}
    <ellipse cx="24.5" cy="38" rx="2.4" ry="6" fill="#fff" opacity="0.45" transform="rotate(18 24.5 38)" />
  {:else if id === 'ing:kiwi'}
    <circle cx="32" cy="33" r="24" fill="#8A6A3E" />
    <circle cx="32" cy="33" r="21.5" fill="#8DBF3F" />
    <circle cx="32" cy="33" r="15" fill="#A5D255" />
    {#each KIWI as deg (deg)}
      {@const [x1, y1] = at(32, 33, 7, deg + 15)}
      {@const [x2, y2] = at(32, 33, 19, deg + 15)}
      <path d="M{x1} {y1}L{x2} {y2}" stroke="#C6E788" stroke-width="1.2" opacity="0.85" stroke-linecap="round" />
    {/each}
    <ellipse cx="32" cy="33" rx="6.5" ry="5.5" fill="#F4F1CF" />
    {#each KIWI as deg (deg)}
      {@const [x, y] = at(32, 33, 10, deg)}
      <ellipse cx={x} cy={y} rx="0.95" ry="1.9" fill="#2B2D42" transform="rotate({deg + 90} {x} {y})" />
    {/each}
    <path d="M13.5 26A19.5 19.5 0 0 1 24 14.5" stroke="#fff" stroke-width="2.4" opacity="0.45" fill="none" stroke-linecap="round" />
  {:else if id === 'ing:coconut'}
    <path d="M7 31C7 47 18 58 32 58C46 58 57 47 57 31Z" fill="#7A5235" />
    <path d="M12 38C14 46 19 51 25 54" stroke="#A3734F" stroke-width="2.5" fill="none" stroke-linecap="round" />
    <path d="M36 44l4 2M44 39l3 3M29 50l4 1M47 48l2 3M39 52l3 1" stroke="#5E3E27" stroke-width="1.6" stroke-linecap="round" />
    <ellipse cx="32" cy="31" rx="25" ry="7.5" fill="#FFFDF5" />
    <ellipse cx="32" cy="31.6" rx="20" ry="5" fill="#E9D8C2" />
    <path d="M39 31L47 6.5L54.5 8.5" stroke="#FF5D73" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M42.5 21L45 13.5" stroke="#fff" stroke-width="1.4" opacity="0.7" stroke-linecap="round" />
  {:else if id === 'ing:yogurt'}
    <path d="M15 27H49L45 55Q44.6 58 41.5 58H22.5Q19.4 58 19 55Z" fill="#fff" stroke="#EAD2DC" stroke-width="1.5" stroke-linejoin="round" />
    <path d="M16.6 38H47.4L46.1 47H17.9Z" fill="#FF8FA3" />
    <path d="M32 45C27 41.5 28.5 38.8 31 39.5C31.6 39.7 32 40.2 32 40.6C32 40.2 32.4 39.7 33 39.5C35.5 38.8 37 41.5 32 45Z" fill="#fff" />
    <path d="M21 31L22.6 53" stroke="#F4E6EC" stroke-width="2.4" stroke-linecap="round" />
    <rect x="13" y="23" width="38" height="6.5" rx="3.25" fill="#F9DCE7" />
    <path d="M17 24C16 17 22 14 26 16C27 10 35 8 38 13C43 11 48 15 47 24Z" fill="#FFF4F8" stroke="#EAD2DC" stroke-width="1.5" stroke-linejoin="round" />
    <path d="M33 9.5C34 5.5 38 5.5 38.5 8" stroke="#EAD2DC" stroke-width="1.5" fill="none" stroke-linecap="round" />
    <path d="M21.5 19.5C22.5 17.5 24.5 16.8 26 17.2" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" />
    <circle cx="41.5" cy="15.5" r="3.4" fill="#E63946" />
    <circle cx="40.4" cy="14.4" r="0.9" fill="#fff" opacity="0.6" />
  {:else if id === 'ing:avocado'}
    <path d="M32 5C41.5 5 45.5 17 47.5 27.5C50.5 42 44.5 59 32 59C19.5 59 13.5 42 16.5 27.5C18.5 17 22.5 5 32 5Z" fill="#3E6B2A" />
    <path d="M32 8.5C39.5 8.5 42.8 19 44.5 28.5C47.2 41.5 42 55.5 32 55.5C22 55.5 16.8 41.5 19.5 28.5C21.2 19 24.5 8.5 32 8.5Z" fill="#8DBF3F" />
    <path d="M32 12C38 12 40.5 21 42 29.5C44.5 41 40.5 52 32 52C23.5 52 19.5 41 22 29.5C23.5 21 26 12 32 12Z" fill="#DDEFA5" />
    <circle cx="32" cy="38" r="9" fill="#9A6440" />
    <path d="M26 34.5C27.4 31.6 29.6 30.3 31.6 30.2" stroke="#C98D63" stroke-width="2" fill="none" stroke-linecap="round" />
  {:else if id === 'ing:dragonfruit'}
    {#each DRAGON_BRACTS as [x, y, a], i (i)}
      <g transform="translate({x} {y}) rotate({a})">
        <path d="M0 6C-3.5 2 -3 -4 0 -8C3 -4 3.5 2 0 6Z" fill="#E0377F" />
        <path d="M0 -8C-1.3 -6 -1.5 -4 -1.2 -2.8C-0.4 -3.6 0.4 -3.6 1.2 -2.8C1.5 -4 1.3 -6 0 -8Z" fill="#7CC45A" />
      </g>
    {/each}
    <ellipse cx="32" cy="34" rx="20" ry="23" fill="#E0377F" />
    <ellipse cx="32" cy="34" rx="16.5" ry="19.5" fill="#FBF6F0" />
    {#each DRAGON_SEEDS as [x, y, a], i (i)}
      <ellipse cx={x} cy={y} rx="0.95" ry="1.4" fill="#2B2D42" transform="rotate({a} {x} {y})" />
    {/each}
    <path d="M15.5 26C17 20 20.5 16 25 14" stroke="#FF8CBC" stroke-width="2" fill="none" stroke-linecap="round" />
  {:else if id === 'ing:passionfruit'}
    <path d="M40 10C45 5 53 6 56 9C51 13 45 14 40 10Z" fill="#5BAE4C" />
    <path d="M36 13.5L41 9" stroke="#3F8B3A" stroke-width="2" stroke-linecap="round" />
    <circle cx="32" cy="35" r="23" fill="#7E4BC6" />
    <circle cx="32" cy="35" r="19.5" fill="#FFF1D6" />
    <circle cx="32" cy="35" r="16.5" fill="#F6C343" />
    {#each PASSION_SEEDS as [x, y], i (i)}
      <circle cx={x} cy={y} r="3.1" fill="#F59E1B" />
      <circle cx={x + 0.3} cy={y + 0.4} r="1.35" fill="#3A2A12" />
    {/each}
    <path d="M13 28A20 20 0 0 1 22 16.5" stroke="#A783E0" stroke-width="2" fill="none" stroke-linecap="round" />
  {:else if id === 'ing:honey'}
    <path d="M44 4L36.5 22" stroke="#B5794A" stroke-width="3.2" stroke-linecap="round" />
    <path d="M13 33C13 24 21 21 32 21C43 21 51 24 51 33V45C51 54 43 58 32 58C21 58 13 54 13 45Z" fill="#E8A317" />
    <path d="M43 22.5C48.5 24.5 51 28 51 33V45C51 52 46 56.5 39 57.5C44 53 46 47 46 40V32C46 28 45 25 43 22.5Z" fill="#C98510" opacity="0.55" />
    <rect x="17" y="16" width="30" height="8" rx="4" fill="#C9850F" />
    <path d="M20 23V31C20 33.5 23.5 33.5 23.5 31V27C23.5 25.5 26 25.5 26 27V29C26 31 29 31 29 29V23Z" fill="#F6C343" />
    <path d="M32 36l6 3.5v7l-6 3.5l-6-3.5v-7Z" fill="#FFF1C7" />
    <path d="M17.5 38C17.5 34 19 31 21.5 29.5" stroke="#FFD66B" stroke-width="2.5" fill="none" stroke-linecap="round" />
  {:else if id === 'equip:blender_speed_1'}
    {@render blender('#FFB627')}
    {@render bolt(44, 4, 0.95)}
  {:else if id === 'equip:blender_speed_2'}
    {@render blender('#FF5D73')}
    {@render bolt(44, 4, 0.95)}
    {@render bolt(4, 10, 0.72)}
  {:else if id === 'equip:second_blender'}
    <g transform="translate(19 1) scale(0.78)">{@render blender('#FF5D73')}</g>
    <g transform="translate(-4 10) scale(0.78)">{@render blender('#FFB627')}</g>
  {:else if id === 'equip:bell_1'}
    {@render bell()}
  {:else if id === 'equip:bell_2'}
    {@render bell()}
    <path d="M11 27L6 22M9 34L3 33" stroke="#FFB627" stroke-width="2.6" stroke-linecap="round" />
    <path d={star(50, 11, 5.5, 2.2, 4)} fill="#FFD23F" stroke="#C47F00" stroke-width="1" stroke-linejoin="round" />
  {:else if id === 'decor:plant'}
    <path d="M30 38C21 40 12 37 6 30C15 28 24 31 30 38Z" fill="#2F8A43" />
    <path d="M34 38C43 40 52 37 58 30C49 28 40 31 34 38Z" fill="#2F8A43" />
    <path d="M31 37C21 34 14 26 12 15C22 18 29 26 31 37Z" fill="#3F9B4F" />
    <path d="M33 37C43 34 50 26 52 15C42 18 35 26 33 37Z" fill="#3F9B4F" />
    <path d="M32 36C26 26 26 14 32 4C38 14 38 26 32 36Z" fill="#4FAE5C" />
    <path d="M32 32V10M29 34C24 30 19 25 16 19M35 34C40 30 45 25 48 19" stroke="#7CC86F" stroke-width="1.2" fill="none" stroke-linecap="round" />
    <path d="M18 40H46L42.5 57Q42 59.5 39.5 59.5H24.5Q22 59.5 21.5 57Z" fill="#C8643C" />
    <rect x="16" y="36" width="32" height="7" rx="2.5" fill="#D97A4F" />
    <path d="M22.5 46L24.2 56" stroke="#E38D63" stroke-width="2" stroke-linecap="round" />
  {:else if id === 'decor:balloons'}
    <path d="M18.5 36C20 44 27 50 32 60M32 30C31 42 33 50 32 60M45.5 35C44 44 37 50 32 60" stroke="#8E90A6" stroke-width="1.2" fill="none" />
    <ellipse cx="32" cy="16.5" rx="10.5" ry="12.5" fill="#FF5D73" />
    <path d="M30.5 30.5L32 28.8L33.5 30.5Z" fill="#D9465E" />
    <ellipse cx="18.5" cy="23.5" rx="10" ry="12" fill="#FFB627" />
    <path d="M17 36.5L18.5 35.2L20 36.5Z" fill="#D9931A" />
    <ellipse cx="45.5" cy="22.5" rx="10" ry="12" fill="#3DDC97" />
    <path d="M44 35.5L45.5 34.2L47 35.5Z" fill="#26B57A" />
    <ellipse cx="14.5" cy="19" rx="2.3" ry="4" fill="#fff" opacity="0.5" transform="rotate(20 14.5 19)" />
    <ellipse cx="28" cy="11.5" rx="2.3" ry="4" fill="#fff" opacity="0.5" transform="rotate(20 28 11.5)" />
    <ellipse cx="41.5" cy="18" rx="2.3" ry="4" fill="#fff" opacity="0.5" transform="rotate(20 41.5 18)" />
  {:else if id === 'decor:menu_board'}
    <path d="M16 44L11 59M48 44L53 59" stroke="#9B6B40" stroke-width="3.2" stroke-linecap="round" />
    <rect x="7" y="8" width="50" height="38" rx="4" fill="#9B6B40" />
    <rect x="11" y="12" width="42" height="30" rx="2" fill="#2F4A3F" />
    <path d="M16 18.5H33" stroke="#F6F1E4" stroke-width="2.6" stroke-linecap="round" />
    <circle cx="44" cy="18.5" r="2.6" fill="#FF8FA3" />
    {#each MENU_ROWS as { c, y } (y)}
      <circle cx="17.5" cy={y} r="2.2" fill={c} />
      <path d="M22.5 {y}H38M42 {y}H47.5" stroke="#F6F1E4" stroke-width="1.6" opacity="0.85" stroke-linecap="round" />
    {/each}
  {:else if id === 'decor:lamp'}
    <path d="M13 40L51 40L61 62L3 62Z" fill="#FFE59A" opacity="0.45" />
    <path d="M32 1V18" stroke="#5C5F7A" stroke-width="2" />
    <rect x="28" y="15" width="8" height="5" rx="1.5" fill="#5C5F7A" />
    <path d="M32 19C20 19 12 28 11 40H53C52 28 44 19 32 19Z" fill="#FFB627" />
    <path d="M40.5 21.5C47 24.5 52 31 53 40H47.5C47 32 44.5 26 40.5 21.5Z" fill="#E8930F" opacity="0.5" />
    <ellipse cx="32" cy="40" rx="21" ry="3.4" fill="#C47F00" />
    <path d="M25.5 40A6.5 6.5 0 0 0 38.5 40Z" fill="#FFF6D0" />
    <path d="M18.5 33C20.5 27 24.5 23 29 22" stroke="#FFE19A" stroke-width="2.5" fill="none" stroke-linecap="round" />
  {:else if id === 'decor:fruit_shelf'}
    <rect x="8" y="6" width="5" height="54" rx="2" fill="#8E5E35" />
    <rect x="51" y="6" width="5" height="54" rx="2" fill="#8E5E35" />
    <circle cx="21" cy="21" r="6" fill="#F8A13F" />
    <circle cx="32.5" cy="21" r="6" fill="#F4A238" />
    <path d="M21 15.5l1.6-2.2M32.5 15.5l1.6-2.2" stroke="#3F9B4F" stroke-width="1.8" stroke-linecap="round" />
    <path d="M39 23C42 27.5 48 27 50 20.5C47.5 22.6 43 22.8 40 20.5Z" fill="#F4D35E" />
    <path d="M40 25C43.5 29 48.5 28 50.5 23C47.5 25 43.5 25.6 40.5 24Z" fill="#E6C24A" />
    <rect x="6" y="27" width="52" height="5" rx="2" fill="#B5824F" />
    <path d="M14 50A9 9 0 0 1 32 50Z" fill="#3F9B4F" />
    <path d="M16.2 50A6.8 6.8 0 0 1 29.8 50Z" fill="#F25C6E" />
    <circle cx="39.5" cy="44.5" r="5.5" fill="#8DBF3F" stroke="#8A6A3E" stroke-width="1.6" />
    <path d="M47.5 39.5C51.5 39.5 52.5 43.5 49.8 49.5C47.2 43.5 43.5 39.5 47.5 39.5Z" fill="#E63946" />
    <path d="M45.5 40C47 38.5 48.5 38.5 50 40" stroke="#3F9B4F" stroke-width="1.8" fill="none" stroke-linecap="round" />
    <rect x="6" y="50" width="52" height="5" rx="2" fill="#B5824F" />
  {:else if id === 'decor:neon_sign'}
    <rect x="5" y="7" width="54" height="50" rx="9" fill="#2A2147" />
    <circle cx="11" cy="13" r="1.6" fill="#4A3D8C" />
    <circle cx="53" cy="13" r="1.6" fill="#4A3D8C" />
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M21 22H43L39.5 47H24.5Z M23 31H41" stroke="#FF3CAC" stroke-width="7" opacity="0.28" />
      <path d="M35 22L41 12H46" stroke="#2DE2E6" stroke-width="7" opacity="0.28" />
      <path d="M21 22H43L39.5 47H24.5Z M23 31H41" stroke="#FF3CAC" stroke-width="2.8" />
      <path d="M35 22L41 12H46" stroke="#2DE2E6" stroke-width="2.8" />
      <path d="M21 22H43L39.5 47H24.5Z" stroke="#FFD6EF" stroke-width="0.9" />
    </g>
  {:else if id === 'decor:lucky_cat'}
    <path d="M44 35C48 31 50 23 49 17C52 15.5 55.5 18 54.5 22C53.5 28 50.5 34 46.5 38Z" fill="#fff" stroke="#E2D5C6" stroke-width="1.5" stroke-linejoin="round" />
    <circle cx="51.6" cy="18.5" r="1.5" fill="#FF8FA3" />
    <path d="M16 59C14 45 18 35 24 31H40C46 35 50 45 48 59Z" fill="#fff" stroke="#E2D5C6" stroke-width="1.5" stroke-linejoin="round" />
    <path d="M19 21L20 8L28.5 15Z M45 21L44 8L35.5 15Z" fill="#fff" stroke="#E2D5C6" stroke-width="1.5" stroke-linejoin="round" />
    <ellipse cx="32" cy="25.5" rx="15" ry="12.5" fill="#fff" stroke="#E2D5C6" stroke-width="1.5" />
    <path d="M21.4 17.5L21.8 11.5L26.2 15.3Z M42.6 17.5L42.2 11.5L37.8 15.3Z" fill="#FF8FA3" />
    <path d="M38 15C41.5 13.6 45 15 45.5 19.5C42.5 19.6 39.8 18 38 15Z" fill="#F8A13F" />
    <path d="M23.5 25Q26 22.4 28.5 25M35.5 25Q38 22.4 40.5 25" stroke="#2B2D42" stroke-width="1.8" fill="none" stroke-linecap="round" />
    <ellipse cx="32" cy="28" rx="1.3" ry="1" fill="#FF8FA3" />
    <path d="M30.2 29.6Q32 31.4 33.8 29.6" stroke="#2B2D42" stroke-width="1.3" fill="none" stroke-linecap="round" />
    <path d="M19 27.5H24.5M19.5 30.5L24.5 29.4M45 27.5H39.5M44.5 30.5L39.5 29.4" stroke="#C9BBAA" stroke-width="1" stroke-linecap="round" />
    <path d="M22 36Q32 41.5 42 36" stroke="#E63946" stroke-width="3.6" fill="none" stroke-linecap="round" />
    <circle cx="32" cy="40.6" r="3.2" fill="#F5B700" />
    <ellipse cx="25.5" cy="49.5" rx="5.2" ry="7.2" fill="#F5B700" stroke="#D99A00" stroke-width="1.2" />
    <path d="M23.5 46.5V52.5M27.5 46.5V52.5" stroke="#D99A00" stroke-width="1" />
  {:else if id === 'decor:aquarium'}
    <rect x="10" y="52" width="44" height="7" rx="2" fill="#5C5F7A" />
    <rect x="6" y="14" width="52" height="39" rx="5" fill="#BDEBF5" />
    <rect x="6" y="19" width="52" height="34" rx="4" fill="#7FD3E8" />
    <path d="M6 46Q20 41.5 32 44.5T58 43.5V48Q58 53 53 53H11Q6 53 6 48Z" fill="#F0D9A0" />
    <path d="M14 46C11 40 16 36 13 30M19 45C17.5 40 21.5 37 19.5 33" stroke="#3F9B4F" stroke-width="2.6" fill="none" stroke-linecap="round" />
    <path d="M27 31C30 27.5 37 27.5 40 31C37 34.5 30 34.5 27 31Z" fill="#FF8A4D" />
    <path d="M40 31L45 27.5V34.5Z" fill="#FF8A4D" />
    <circle cx="30.5" cy="30.2" r="1" fill="#2B2D42" />
    <path d="M43 40C45 38 49 38 51 40C49 42 45 42 43 40Z" fill="#FFD23F" />
    <path d="M43 40L40 38V42Z" fill="#FFD23F" />
    <circle cx="24" cy="25" r="1.8" fill="none" stroke="#fff" stroke-width="1.1" />
    <circle cx="21.5" cy="20.5" r="1.2" fill="none" stroke="#fff" stroke-width="1" />
    <path d="M10.5 22V36" stroke="#fff" stroke-width="2" opacity="0.6" stroke-linecap="round" />
    <rect x="4" y="11" width="56" height="5" rx="2.5" fill="#5C5F7A" />
  {:else if wide}
    {@const skin = id.slice('skin:'.length) as keyof typeof SKIN_STYLES}
    {@const st = SKIN_STYLES[skin]}
    {@const sc = SKIN_SCENE[skin]}
    <rect width="108" height="80" fill={st.wall} />
    <rect y="40" width="108" height="13" fill={sc.wall2} />
    <rect y="52" width="108" height="28" fill={st.floor} />
    {#if skin === 'cafe'}
      {#each [0, 1, 2, 3, 4, 5, 6] as i (i)}
        <rect x={i * 16} y="52" width="8" height="7" fill={sc.floor2} />
        <rect x={i * 16 + 8} y="59" width="8" height="7" fill={sc.floor2} />
        <rect x={i * 16} y="66" width="8" height="7" fill={sc.floor2} />
        <rect x={i * 16 + 8} y="73" width="8" height="7" fill={sc.floor2} />
      {/each}
      <rect y="39" width="108" height="2.4" fill={sc.trim} />
      <rect x="8" y="12" width="30" height="22" rx="2.5" fill={sc.outsideTop} stroke={sc.trim} stroke-width="2.5" />
      <rect x="9.3" y="27" width="27.4" height="5.7" fill={sc.outsideGround} />
      <rect x="6" y="5" width="34" height="6" fill="#fff" />
      {#each [0, 1, 2, 3, 4] as i (i)}
        <rect x={6 + i * 7} y="5" width="3.5" height="6" fill={st.accent} />
        <circle cx={7.75 + i * 7} cy="11" r="1.75" fill={st.accent} />
        <circle cx={11.25 + i * 7} cy="11" r="1.75" fill="#fff" />
      {/each}
      <path d="M44 6Q70 12 104 6" stroke={sc.trim} stroke-width="1" fill="none" />
      {#each BUNTING_X as x, i (x)}
        <path d="M{x} {7.2 + Math.sin(((x - 44) / 60) * Math.PI) * 2.6}l3.5 7l3.5 -7Z" fill={['#ffb627', st.accent, '#3ddc97'][i % 3]} />
      {/each}
      <rect x="88" y="16" width="20" height="38" rx="2" fill={sc.door} />
    {:else if skin === 'beach'}
      {#each SAND_SPECKS as [x, y] (x)}
        <ellipse cx={x} cy={y} rx="5" ry="1.4" fill={sc.floor2} />
      {/each}
      <rect y="39" width="108" height="2.4" fill={sc.trim} />
      <rect x="8" y="10" width="30" height="24" rx="2.5" fill={sc.outsideTop} stroke={sc.trim} stroke-width="2.5" />
      <circle cx="30" cy="17" r="3.6" fill="#ffd23f" />
      <rect x="9.3" y="23" width="27.4" height="6" fill={sc.accent2} />
      <rect x="9.3" y="29" width="27.4" height="3.7" fill={sc.outsideGround} />
      <path d="M96 23V54" stroke="#fff" stroke-width="1.6" />
      <path d="M80 25Q96 8 112 25Z" fill="#fff" />
      <path d="M80 25Q86 16 92 12.6L94.5 25Z M98 12.6Q106 15 112 25H101.5Z" fill={st.accent} />
      <ellipse cx="88" cy="38" rx="4.2" ry="14" fill={sc.accent2} transform="rotate(14 88 38)" />
      <path d="M85.5 26L90.6 50" stroke={st.accent} stroke-width="1.6" />
    {:else if skin === 'japan'}
      {#each [0, 1, 2, 3] as i (i)}
        <rect y={52 + i * 7} width="108" height="3.5" fill={sc.floor2} />
      {/each}
      <rect x="0" y="0" width="108" height="4" fill={sc.trim} />
      <rect x="2" y="0" width="3.5" height="53" fill={sc.trim} />
      <rect x="82" y="0" width="3.5" height="53" fill={sc.trim} />
      <rect x="9" y="10" width="30" height="24" fill="#fbf5e8" stroke={sc.trim} stroke-width="2" />
      <path d="M19 10V34M29 10V34M9 18H39M9 26H39" stroke={sc.trim} stroke-width="1" />
      <rect x="88" y="10" width="20" height="43" fill="#5b3a22" />
      <path d="M88 10H96.5V27H88Z M97.5 10H106V27H97.5Z" fill={sc.door} />
      <circle cx="97" cy="18" r="3" fill="none" stroke="#fff" stroke-width="1.2" />
      {#each [56, 72] as x (x)}
        <circle cx={x} cy="17" r="8" fill="#ffdfb0" opacity="0.55" />
        <ellipse cx={x} cy="17" rx="5" ry="6.5" fill={st.accent} />
        <rect x={x - 3} y="9.4" width="6" height="2" rx="0.8" fill="#2B2D42" />
        <rect x={x - 3} y="22.6" width="6" height="2" rx="0.8" fill="#2B2D42" />
      {/each}
    {:else}
      <path d="M0 58H108M0 66H108M0 74H108M18 52L10 80M40 52L36 80M62 52L66 80M86 52L94 80" stroke={sc.trim} stroke-width="0.8" opacity="0.8" />
      <rect x="8" y="10" width="30" height="25" rx="2.5" fill={sc.outsideTop} stroke={sc.trim} stroke-width="2" />
      <circle cx="31" cy="16" r="2.6" fill="#fff3c4" />
      <path d="M9 34.5V22H14V18H20V24H23V14H30V26H34V20H37V34.5Z" fill={sc.outsideGround} />
      {#each NEON_WINDOWS as [x, y], i (i)}
        <rect x={x - 0.5} y={y + 6} width="1.6" height="1.6" fill="#ffd23f" />
      {/each}
      <g fill="none" stroke-linecap="round">
        <rect x="56" y="8" width="26" height="16" rx="8" stroke={st.accent} stroke-width="5" opacity="0.3" />
        <rect x="56" y="8" width="26" height="16" rx="8" stroke={st.accent} stroke-width="1.8" />
        <path d="M63 16H75" stroke={sc.accent2} stroke-width="4.5" opacity="0.3" />
        <path d="M63 16H75" stroke={sc.accent2} stroke-width="1.6" />
      </g>
      <rect x="90" y="14" width="18" height="40" rx="2" fill={sc.door} stroke={st.accent} stroke-width="1.2" />
    {/if}
    <rect x="40" y="38" width="46" height="26" rx="2" fill={st.counter} />
    <rect x="38" y="34.5" width="50" height="4.5" rx="1.5" fill={sc.counterTop} />
    {#if skin === 'beach'}
      {#each [0, 1, 2, 3, 4, 5, 6] as i (i)}<rect x={42 + i * 6.3} y="39" width="2.2" height="25" fill={sc.counterTrim} opacity="0.7" />{/each}
    {:else if skin === 'neon'}
      <path d="M40 40H86" stroke={sc.accent2} stroke-width="4" opacity="0.3" /><path d="M40 40H86" stroke={sc.accent2} stroke-width="1.4" />
    {:else}
      <rect x="40" y="58" width="46" height="2.5" fill={sc.counterTrim} />
    {/if}
    <circle cx="50" cy="32.5" r="2.4" fill="#F4D35E" />
    <circle cx="55.5" cy="32.5" r="2.4" fill="#E63946" />
    <circle cx="61" cy="32.5" r="2.4" fill="#F8A13F" />
    <path d="M70 21H78L77 34.5H71Z" fill="#E3F4FF" stroke="#9CC9E8" stroke-width="0.8" />
    <path d="M70.6 28H77.4L77 34.5H71Z" fill={st.accent} />
  {/if}
</svg>

<style>
  .art {
    display: block;
    width: 100%;
    height: 100%;
    overflow: visible;
    filter:
      drop-shadow(1.2px 0 0 #fff) drop-shadow(-1.2px 0 0 #fff)
      drop-shadow(0 1.2px 0 #fff) drop-shadow(0 -1.2px 0 #fff)
      drop-shadow(0 2px 1.5px rgba(43, 45, 66, 0.22));
  }
  .wide {
    overflow: hidden;
    filter: none;
  }
  .flat:not(.wide) { filter: drop-shadow(0 1.5px 0 rgba(43, 45, 66, 0.2)); }
</style>
