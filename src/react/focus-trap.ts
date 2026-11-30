export interface FocusTrapKeyEvent {
  readonly key: string;
  readonly shiftKey: boolean;
  preventDefault(): void;
}

export class FocusTrap {
  private static readonly focusableSelector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',');

  constructor(private readonly container: HTMLElement) {}

  focusFirst(): void {
    this.focusables()[0]?.focus();
  }

  contain(event: FocusTrapKeyEvent): void {
    if (event.key !== 'Tab') {
      return;
    }
    const focusables = this.focusables();
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = this.container.ownerDocument.activeElement;
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  private focusables(): HTMLElement[] {
    return [...this.container.querySelectorAll<HTMLElement>(FocusTrap.focusableSelector)];
  }
}
