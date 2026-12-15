<svelte:options runes />

<span class="coin" aria-hidden="true"></span>

<style>
  .coin {
    display: inline-block;
    flex: none;
    width: 1.05em;
    height: 1.05em;
    border-radius: 50%;
    vertical-align: -0.17em;
    background:
      radial-gradient(circle at 34% 28%, rgba(255, 249, 214, 0.95) 0 14%, transparent 16%),
      radial-gradient(circle, var(--coin) 0 50%, #d99a00 52% 58%, var(--coin) 60%);
    box-shadow: inset 0 -0.12em 0 rgba(150, 96, 0, 0.45), 0 0.06em 0 rgba(43, 45, 66, 0.2);
  }
</style>
