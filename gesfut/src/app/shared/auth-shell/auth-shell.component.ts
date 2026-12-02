import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, Input, Signal, ViewEncapsulation, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

/** D3: a partir de 1024 px las pantallas de auth van en split (marca a la izquierda, formulario a la derecha). */
export const AUTH_SPLIT_QUERY = '(min-width: 1024px)';

/** true cuando corresponde el split de desktop. Llamar en un contexto de inyección (campo de la clase). */
export function desktopAuthLayout(): Signal<boolean> {
  const mq = typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(AUTH_SPLIT_QUERY) : null;
  const state = signal(!!mq?.matches);
  if (mq) {
    const onChange = (e: MediaQueryListEvent) => state.set(e.matches);
    mq.addEventListener('change', onChange);
    inject(DestroyRef).onDestroy(() => mq.removeEventListener('change', onChange));
  }
  return state.asReadonly();
}

/**
 * Cascarón de las pantallas de auth. Debajo de 1024 px no agrega nada (el contenido queda como siempre);
 * desde 1024 px muestra el panel de marca y deja el formulario a la derecha, sin header ni footer de la app.
 */
@Component({
  selector: 'app-auth-shell',
  imports: [RouterLink, NgTemplateOutlet],
  encapsulation: ViewEncapsulation.None,
  styleUrl: './auth-shell.component.scss',
  template: `
    <ng-template #content><ng-content /></ng-template>
    @if (active) {
    <div class="auth-shell">
      <aside class="auth-brand">
        <svg class="auth-pitch" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1050 680" fill="none" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice"><g stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><rect x="24" y="24" width="1002" height="632"/><line x1="525" y1="24" x2="525" y2="656"/><circle cx="525" cy="340" r="91.5"/><circle cx="525" cy="340" r="4" fill="currentColor" stroke="none"/><path d="M24 138.4h165v403.2H24"/><path d="M24 248.4h55v183.2H24"/><path d="M1026 138.4H861v403.2h165"/><path d="M1026 248.4H971v183.2h55"/><circle cx="134" cy="340" r="4" fill="currentColor" stroke="none"/><circle cx="916" cy="340" r="4" fill="currentColor" stroke="none"/><path d="M189 273.2 A91.5 91.5 0 0 1 189 406.8"/><path d="M861 273.2 A91.5 91.5 0 0 0 861 406.8"/><path d="M24 44 A20 20 0 0 0 44 24"/><path d="M1006 24 A20 20 0 0 0 1026 44"/><path d="M1026 636 A20 20 0 0 0 1006 656"/><path d="M44 656 A20 20 0 0 0 24 636"/></g></svg>
        <a class="auth-wordmark" routerLink="/" aria-label="Gesfut, ir al inicio">GESFUT<span class="dot" aria-hidden="true">•</span></a>
        <p class="auth-phrase">Tu torneo,<br>en un mismo<br><span class="accent">lugar.</span></p>
        <p class="auth-credit">© {{ year }}. Equipo Gesfut</p>
      </aside>
      <div class="auth-main">
        <div class="auth-col"><ng-container [ngTemplateOutlet]="content" /></div>
      </div>
    </div>
    } @else {
      <ng-container [ngTemplateOutlet]="content" />
    }
  `,
})
export class AuthShellComponent {
  /** false: no dibuja el split y deja el contenido tal cual (p. ej. «Cambiar contraseña» dentro del panel). */
  @Input() active = true;
  protected readonly year = new Date().getFullYear();
}
