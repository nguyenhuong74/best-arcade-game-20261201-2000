// Comet Courier — keyboard and mouse input. The ship answers the same
// frame: arrows / A-D steer, Space or a click dashes, Enter or a click
// starts and restarts. The mouse steers by position when it moves.

export function createInput(canvas) {
  const keys = new Set();
  let mouseX = null;      // last mouse x in canvas pixels, null until moved
  let mouseActive = false;
  let dashQueued = false; // a dash request waiting to be consumed
  let startQueued = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    keys.add(key);
    if (key === ' ' || key === 'arrowup' || key === 'arrowdown') event.preventDefault();
    if (key === ' ') dashQueued = true;
    if (key === 'enter') startQueued = true;
  }
  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    mouseX = (event.clientX - rect.left) * scale;
    mouseActive = true;
  }
  function onMouseDown(event) {
    onMouseMove(event);
    dashQueued = true;
    startQueued = true;
  }
  function onBlur() {
    keys.clear();
    mouseActive = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('blur', onBlur);

  return {
    /** -1, 0 or 1 from the keys held down right now. */
    steer() {
      const left = keys.has('arrowleft') || keys.has('a');
      const right = keys.has('arrowright') || keys.has('d');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The mouse position when the mouse is steering, else null. */
    mousePosition() {
      return mouseActive ? mouseX : null;
    },
    /** True once when a dash was requested since the last call. */
    takeDash() {
      const d = dashQueued;
      dashQueued = false;
      return d;
    },
    /** True once when start/restart was requested since the last call. */
    takeStart() {
      const s = startQueued;
      startQueued = false;
      return s;
    },
  };
}
