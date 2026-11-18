import '@testing-library/jest-dom/vitest';
import { afterEach } from 'vitest';

const isDom = typeof window !== 'undefined' && typeof document !== 'undefined';

if (isDom) {
  const { cleanup } = await import('@testing-library/react');
  await import('@/i18n');

  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  // jsdom has no <dialog> modal API and no matchMedia
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    };
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  }
  if (!window.matchMedia) {
    window.matchMedia = (query: string) =>
      ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList;
  }
}
