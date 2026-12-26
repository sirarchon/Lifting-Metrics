// Hands the backup file to the phone and remembers when, and takes one back in.
import { h } from './dom.js';
import { makeBackup, readBackup } from './backup.js';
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

// A hidden file box to click(). Passes on what the backup holds, or null if it is not one.
export function backupFile(onread) {
  const box = h('input', {
    type: 'file', accept: '.json,application/json', hidden: true,
    onchange: async () => {
      const text = await box.files[0]?.text();
      if (text != null) onread(readBackup(text));
    },
  });
  return box;
}
