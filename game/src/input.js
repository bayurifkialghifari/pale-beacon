// Keyboard and mouse in, intent out. Held keys drive the ship and the rover; one-shot keys
// (land, autopilot, reserve, restart) are consumed once per press so a held key cannot repeat.
const HELD = new Set([
  'KeyW', 'ArrowUp', 'KeyS', 'ArrowDown', 'KeyA', 'ArrowLeft', 'KeyD', 'ArrowRight', 'Space',
]);

export function createInput(canvas, onWorldClick) {
  const down = new Set();
  const pressed = new Set();

  function onKeyDown(event) {
    if (HELD.has(event.code)) event.preventDefault();
    if (!down.has(event.code)) pressed.add(event.code);
    down.add(event.code);
  }

  function onKeyUp(event) {
    down.delete(event.code);
  }

  function onPointerDown(event) {
    if (event.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    onWorldClick(event.clientX - rect.left, event.clientY - rect.top);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => down.clear());
  canvas.addEventListener('pointerdown', onPointerDown);

  function held(...codes) {
    for (const code of codes) if (down.has(code)) return true;
    return false;
  }

  function hit(...codes) {
    for (const code of codes) {
      if (pressed.has(code)) {
        pressed.delete(code);
        return true;
      }
    }
    return false;
  }

  /** The intent for this frame. Edge flags are consumed by reading them. */
  function take() {
    const thrust = held('KeyW', 'ArrowUp') ? 1 : held('KeyS', 'ArrowDown') ? -1 : 0;
    const turn = held('KeyA', 'ArrowLeft') ? -1 : held('KeyD', 'ArrowRight') ? 1 : 0;
    const actions = {
      thrust,
      turn,
      drive: turn,
      scan: held('Space'),
      sample: hit('Space'),
      interact: hit('KeyE'),
      autopilot: hit('KeyF'),
      reserve: hit('KeyR'),
      restart: hit('Enter', 'NumpadEnter'),
      back: hit('KeyQ', 'Escape'),
    };
    pressed.clear();
    return actions;
  }

  return { take };
}
