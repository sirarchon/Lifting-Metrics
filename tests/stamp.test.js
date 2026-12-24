import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stamped } from '../scripts/stamp.js';

test('sw.js matches the app files (if not, run: npm run stamp)', () => {
  const { current, next } = stamped();
  assert.ok(current === next, 'run: npm run stamp');
});
