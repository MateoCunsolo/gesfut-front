import { DestroyRef, Signal, inject, signal } from '@angular/core';

/**
 * D5: true solo en el cascarón de escritorio del organizador (ruta /admin/** y ancho >= 1024 px, igual que D1).
 * La vista publica comparte componentes con el admin y no cambia: ahi siempre vale false.
 */
export function adminDesktopSignal(minWidth = 1024): Signal<boolean> {
  const inAdmin = typeof window !== 'undefined' && /^\/admin(\/|$)/.test(window.location?.pathname ?? '');
  const query = inAdmin && typeof window.matchMedia === 'function' ? window.matchMedia('(min-width: ' + minWidth + 'px)') : null;
  const state = signal(!!query?.matches);
  if (query) {
    const onChange = (event: MediaQueryListEvent) => state.set(event.matches);
    query.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', onChange));
  }
  return state.asReadonly();
}
