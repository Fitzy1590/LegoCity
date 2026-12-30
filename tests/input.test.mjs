import test from 'node:test';
import assert from 'node:assert/strict';
import { createInput } from '../src/controls/InputHandler.js';

test('a key still held when the window loses focus is let go', () => {
  const window = new EventTarget();
  globalThis.window = window;
  const input = createInput({});
  window.dispatchEvent(Object.assign(new Event('keydown'), { code: 'ArrowUp' }));
  assert.equal(input.state.go, true);
  window.dispatchEvent(new Event('blur'));
  assert.equal(input.state.go, false);
  delete globalThis.window;
});
