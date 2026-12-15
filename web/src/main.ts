import './app.css';
import { mount, type Component } from 'svelte';

function pickRoot(q: URLSearchParams): Promise<{ default: Component }> {
  if (q.get('scene') === 'demo') return import('./scene/Demo.svelte');
  const ui = q.get('ui');
  if (ui === 'demo') return import('./ui/Demo.svelte');
  if (ui === 'shop') return import('./shop/Demo.svelte');
  if (ui === 'profile') return import('./profile/Demo.svelte');
  return import('./App.svelte');
}

pickRoot(new URLSearchParams(location.search)).then(({ default: Root }) => {
  mount(Root, { target: document.getElementById('app')! });
});
