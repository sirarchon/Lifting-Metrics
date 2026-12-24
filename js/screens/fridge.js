import { h, go } from '../dom.js';
import { state } from '../store.js';
import { findSnacks } from '../snacks.js';

let snacks = [];
let message = '';
let busy = false;

// Smaller photos upload faster and cost less. 1280 pixels is plenty to see what is there.
async function shrink(file) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
  const canvas = h('canvas', { width: Math.round(image.width * scale), height: Math.round(image.height * scale) });
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
}

export function fridgeScreen() {
  const list = h('div', { class: 'scroll', 'aria-live': 'polite' });
  const main = h('button', { class: 'main' });
  const label = h('span', null, 'Protein');
  const camera = h('input', {
    type: 'file', accept: 'image/*', capture: 'environment', hidden: true,
    onchange: async () => {
      const file = camera.files[0];
      if (!file || busy) return;
      camera.value = '';
      [busy, message, snacks] = [true, '', []];
      refresh();
      try {
        snacks = await findSnacks(await shrink(file), state.apiKey);
      } catch (error) {
        message = error.forScreen ? error.message : 'That photo could not be opened';
        if (!error.forScreen) console.error(error);
      }
      busy = false;
      refresh();
    },
  });

  function show() {
    list.replaceChildren(...(message
      ? [h('p', { class: 'message' }, message)]
      : !snacks.length && !busy
      ? [h('p', { class: 'message' }, 'Take a photo of your fridge and get a few high-protein snack ideas.'),
         !state.apiKey && h('p', { class: 'hint' }, 'It uses Claude, so it needs a Claude API key first.')].filter(Boolean)
      : snacks.map((snack) => h('div', { class: 'snack' },
          h('span', { class: 'name' }, snack.name),
          h('span', { class: 'protein' }, `~${snack.protein} g`),
          h('span', { class: 'uses' }, snack.uses)))));
    label.hidden = !snacks.length;
    main.disabled = busy;
    main.textContent = !state.apiKey ? 'Add API key' : busy ? 'Looking' : 'Take photo';
    main.onclick = () => (state.apiKey ? camera.click() : go('setup/key'));
  }
  refresh = show; // an answer that arrives after switching tabs still lands here
  show();

  return h('main', { class: 'screen fridge' },
    h('div', { class: 'top' }, h('button', { class: 'back', onclick: () => go('setup') }, 'Setup'), label),
    h('h1', null, 'Fridge snacks'), list, camera, main);
}
let refresh = () => {};
