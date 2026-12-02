/// <reference types="vite/client" />

declare module 'bootstrap' {
  export class Offcanvas {
    constructor(element: Element | string, options?: Record<string, unknown>);
    show(): void;
    hide(): void;
  }
  export class Modal {
    constructor(element: Element | string, options?: Record<string, unknown>);
    show(): void;
    hide(): void;
  }
  export class Toast {
    constructor(element: Element | string, options?: { delay?: number; autohide?: boolean });
    show(): void;
    hide(): void;
  }
  export class Collapse {
    static getOrCreateInstance(
      element: Element | string,
      options?: { toggle?: boolean }
    ): Collapse;
    show(): void;
    hide(): void;
  }
}
