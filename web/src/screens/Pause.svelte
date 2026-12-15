<script lang="ts">
  import Button from '../ui/Button.svelte';
  import Modal from '../ui/Modal.svelte';

  interface Props { onResume: () => void; onQuit: () => void }
  let { onResume, onQuit }: Props = $props();
</script>

<div class="pause" data-testid="screen-pause">
  <Modal title="พักเกม" onClose={onResume}>
    <p class="warn">ออกตอนนี้ เหรียญในด่านนี้จะหายไป</p>
    <div class="actions">
      <Button size="lg" onclick={onResume}>เล่นต่อ</Button>
      <Button variant="danger" onclick={onQuit}>ออกจากด่าน</Button>
    </div>
  </Modal>
</div>

<style>
  .warn {
    margin: 0 0 22px;
    color: var(--ink-soft);
    font-size: 1rem;
    line-height: 1.6;
  }
  .actions {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
</style>
