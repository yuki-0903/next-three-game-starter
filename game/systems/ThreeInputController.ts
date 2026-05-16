import type { InputState } from "@/game/types/InputState";

const JOYSTICK_RADIUS = 48;

export class ThreeInputController {
  readonly state: InputState = {
    direction: { x: 0, y: 0 },
    pointerDown: false,
    joystickActive: false
  };

  private readonly pressedKeys = new Set<string>();
  private readonly joystickElement: HTMLDivElement;
  private joystickPointerId: number | null = null;
  private joystickOrigin = { x: 0, y: 0 };

  constructor(private readonly target: HTMLElement) {
    this.joystickElement = document.createElement("div");
    this.joystickElement.className = "virtual-joystick";
    this.target.append(this.joystickElement);

    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    target.addEventListener("pointerdown", this.handlePointerDown);
    target.addEventListener("pointermove", this.handlePointerMove);
    target.addEventListener("pointerup", this.handlePointerUp);
    target.addEventListener("pointercancel", this.handlePointerUp);
  }

  dispose() {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    this.target.removeEventListener("pointerdown", this.handlePointerDown);
    this.target.removeEventListener("pointermove", this.handlePointerMove);
    this.target.removeEventListener("pointerup", this.handlePointerUp);
    this.target.removeEventListener("pointercancel", this.handlePointerUp);
    this.joystickElement.remove();
  }

  update() {
    const keyboardX =
      Number(this.pressedKeys.has("ArrowRight") || this.pressedKeys.has("KeyD")) -
      Number(this.pressedKeys.has("ArrowLeft") || this.pressedKeys.has("KeyA"));
    const keyboardY =
      Number(this.pressedKeys.has("ArrowDown") || this.pressedKeys.has("KeyS")) -
      Number(this.pressedKeys.has("ArrowUp") || this.pressedKeys.has("KeyW"));

    if (keyboardX || keyboardY) {
      this.state.direction = normalizeVector(keyboardX, keyboardY);
    } else if (!this.state.joystickActive) {
      this.state.direction = { x: 0, y: 0 };
    }
  }

  private handleKeyDown = (event: KeyboardEvent) => {
    this.pressedKeys.add(event.code);
  };

  private handleKeyUp = (event: KeyboardEvent) => {
    this.pressedKeys.delete(event.code);
  };

  private handlePointerDown = (event: PointerEvent) => {
    if (!shouldUseFloatingJoystick() || this.joystickPointerId !== null) {
      return;
    }

    this.joystickPointerId = event.pointerId;
    this.state.pointerDown = true;
    this.state.joystickActive = true;
    this.joystickOrigin = { x: event.clientX, y: event.clientY };
    this.target.setPointerCapture(event.pointerId);
    this.joystickElement.classList.add("virtual-joystick--active");
    this.positionJoystick(event.clientX, event.clientY);
    this.updateJoystick(event.clientX, event.clientY);
  };

  private handlePointerMove = (event: PointerEvent) => {
    if (event.pointerId !== this.joystickPointerId) {
      return;
    }

    this.updateJoystick(event.clientX, event.clientY);
  };

  private handlePointerUp = (event: PointerEvent) => {
    if (event.pointerId !== this.joystickPointerId) {
      return;
    }

    this.joystickPointerId = null;
    this.state.pointerDown = false;
    this.state.joystickActive = false;
    this.state.direction = { x: 0, y: 0 };
    this.joystickElement.classList.remove("virtual-joystick--active");
    this.joystickElement.style.setProperty("--joystick-knob-x", "0px");
    this.joystickElement.style.setProperty("--joystick-knob-y", "0px");
    this.target.releasePointerCapture(event.pointerId);
  };

  private positionJoystick(clientX: number, clientY: number) {
    const bounds = this.target.getBoundingClientRect();
    this.joystickElement.style.setProperty("--joystick-left", `${clientX - bounds.left}px`);
    this.joystickElement.style.setProperty("--joystick-top", `${clientY - bounds.top}px`);
  }

  private updateJoystick(clientX: number, clientY: number) {
    const dx = clientX - this.joystickOrigin.x;
    const dy = clientY - this.joystickOrigin.y;
    const length = Math.hypot(dx, dy);
    const limitedLength = Math.min(length, JOYSTICK_RADIUS);
    const angle = Math.atan2(dy, dx);
    const knobX = Math.cos(angle) * limitedLength;
    const knobY = Math.sin(angle) * limitedLength;

    this.joystickElement.style.setProperty("--joystick-knob-x", `${knobX}px`);
    this.joystickElement.style.setProperty("--joystick-knob-y", `${knobY}px`);
    this.state.direction = normalizeVector(knobX, knobY);
  }
}

function normalizeVector(x: number, y: number) {
  const length = Math.hypot(x, y);

  if (length <= 0) {
    return { x: 0, y: 0 };
  }

  return {
    x: x / Math.max(length, 1),
    y: y / Math.max(length, 1)
  };
}

function shouldUseFloatingJoystick() {
  if (typeof window === "undefined") {
    return false;
  }

  return window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
}
