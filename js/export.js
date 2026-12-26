// Hands the backup file to the phone and remembers when. Used by Settings and Today.
import { h } from './dom.js';
import { makeBackup } from './backup.js';
import { state, save, today } from './store.js';

export async function backUp() {
  if (!(await exportBackup())) return false;
  state.lastBackup = today();
  save(['lastBackup']);
  return true;
}

async function exportBackup() {
  const name = `lifting-${today()}.json`;
  const file = new File([makeBackup(state, new Date())], name, { type: 'application/json' });
  // On the phone the share sheet offers Save to Files. Elsewhere it downloads.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if (error.name === 'AbortError') return false;
    }
  }
  const url = URL.createObjectURL(file);
  h('a', { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}
