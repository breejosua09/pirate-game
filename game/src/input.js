// Keyboard + mouse input, kept free of the DOM so the sim can be driven
// headless in tests. main.js wires real DOM events onto these methods.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_SAIL_UP = 8;
export const ACTION_SAIL_DOWN = 16;
export const ACTION_CREW_SAILS = 32;
export const ACTION_CREW_GUNS = 64;
export const ACTION_CREW_REPAIR = 128;

const CONFIRM_KEYS = new Set(['Enter', 'Space', 'NumpadEnter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);

export class GameInput {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.mousePressed = false;
  }

  press(code) {
    if (!this.held.has(code)) this.pressed.add(code);
    this.held.add(code);
  }

  release(code) {
    this.held.delete(code);
  }

  setMouse(x, y) {
    this.mouseX = x;
    this.mouseY = y;
  }

  pressMouse(x, y) {
    this.setMouse(x, y);
    if (!this.mouseDown) this.mousePressed = true;
    this.mouseDown = true;
  }

  releaseMouse() {
    this.mouseDown = false;
  }

  // -1 port, 0 steady, 1 starboard.
  helm() {
    const left = this.held.has('ArrowLeft') || this.held.has('KeyA');
    const right = this.held.has('ArrowRight') || this.held.has('KeyD');
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  takeActions() {
    let actions = 0;
    for (const code of this.pressed) {
      if (CONFIRM_KEYS.has(code)) actions |= ACTION_CONFIRM;
      else if (PAUSE_KEYS.has(code)) actions |= ACTION_PAUSE;
      else if (MUTE_KEYS.has(code)) actions |= ACTION_MUTE;
      else if (code === 'ArrowUp' || code === 'KeyW') actions |= ACTION_SAIL_UP;
      else if (code === 'ArrowDown' || code === 'KeyS') actions |= ACTION_SAIL_DOWN;
      else if (code === 'Digit1') actions |= ACTION_CREW_SAILS;
      else if (code === 'Digit2') actions |= ACTION_CREW_GUNS;
      else if (code === 'Digit3') actions |= ACTION_CREW_REPAIR;
    }
    return actions;
  }

  endTick() {
    this.pressed.clear();
    this.mousePressed = false;
  }
}
