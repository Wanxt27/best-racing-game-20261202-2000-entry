// SENJA SPRINT — input.js
// Keyboard and mouse, kept in one place. The game reads `keys` as a set of
// currently-held logical actions; the title and results screens read mouse
// clicks through `consumeClick()`.

export function makeInput() {
  const keys = new Set();
  const clicks = [];
  const map = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'brake',
    KeyP: 'pause',
    KeyR: 'restart',
    KeyM: 'mute',
    Enter: 'confirm',
  };
  const input = {
    keys,
    pressed: new Set(),
    attach(canvas) {
      window.addEventListener('keydown', (e) => {
        const action = map[e.code];
        if (action) {
          e.preventDefault();
          if (!keys.has(action)) input.pressed.add(action);
          keys.add(action);
        }
      });
      window.addEventListener('keyup', (e) => {
        const action = map[e.code];
        if (action) keys.delete(action);
      });
      window.addEventListener('blur', () => keys.clear());
      canvas.addEventListener('click', (e) => {
        const rect = canvas.getBoundingClientRect();
        clicks.push({
          x: (e.clientX - rect.left) * (canvas.width / rect.width),
          y: (e.clientY - rect.top) * (canvas.height / rect.height),
        });
      });
    },
    // One-shot actions (pause, restart, mute): true once per key press.
    takePressed(action) {
      if (input.pressed.has(action)) { input.pressed.delete(action); return true; }
      return false;
    },
    consumeClick() {
      return clicks.shift() ?? null;
    },
    endFrame() {
      input.pressed.clear();
    },
  };
  return input;
}
