let locks = 0;
let savedY = 0;
let previous: {
  bodyPosition: string;
  bodyTop: string;
  bodyWidth: string;
  bodyOverflow: string;
  htmlOverflow: string;
} | null = null;

export function lockBodyScroll() {
  if (!import.meta.client) return;
  locks += 1;
  if (locks !== 1) return;
  savedY = window.scrollY || document.documentElement.scrollTop || 0;
  const { body } = document;
  const html = document.documentElement;
  previous = {
    bodyPosition: body.style.position,
    bodyTop: body.style.top,
    bodyWidth: body.style.width,
    bodyOverflow: body.style.overflow,
    htmlOverflow: html.style.overflow,
  };
  body.style.position = 'fixed';
  body.style.top = `-${savedY}px`;
  body.style.width = '100%';
  body.style.overflow = 'hidden';
  html.style.overflow = 'hidden';
}

export function unlockBodyScroll() {
  if (!import.meta.client || locks === 0) return;
  locks -= 1;
  if (locks !== 0 || !previous) return;
  const { body } = document;
  const html = document.documentElement;
  body.style.position = previous.bodyPosition;
  body.style.top = previous.bodyTop;
  body.style.width = previous.bodyWidth;
  body.style.overflow = previous.bodyOverflow;
  html.style.overflow = previous.htmlOverflow;
  previous = null;
  const y = savedY;
  window.scrollTo(0, y);
  requestAnimationFrame(() => window.scrollTo(0, y));
}

export function useBodyScrollLock(active: MaybeRefOrGetter<boolean>) {
  if (import.meta.server) return;
  let held = false;
  const sync = (on: boolean) => {
    if (on && !held) {
      held = true;
      lockBodyScroll();
    } else if (!on && held) {
      held = false;
      unlockBodyScroll();
    }
  };
  watch(() => toValue(active), sync, { immediate: true });
  onScopeDispose(() => sync(false));
}
