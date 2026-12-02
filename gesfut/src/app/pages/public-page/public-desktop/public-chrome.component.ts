import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { SessionService } from '../../../core/services/manager/session.service';
import { UserComponent } from '../../../shared/user/user.component';

/** Torneo público (desktop): cabecera simple, wordmark + «Ingresar» (o el menú de la cuenta si ya hay sesión). */
@Component({
  selector: 'app-public-header',
  standalone: true,
  imports: [RouterLink, UserComponent],
  template: `
    <div class="pub-header">
      <a class="wordmark" routerLink="/" aria-label="Gesfut, ir al inicio">GESFUT<span class="dot" aria-hidden="true">•</span></a>
      @if (loggedIn()) { <app-user /> } @else { <a class="btn-pill" routerLink="/auth/login">Ingresar</a> }
    </div>
  `,
  styles: `
    :host { display: block; }
    .pub-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; height: 64px; }
    .wordmark { display: inline-flex; align-items: center; min-height: 44px; font-family: var(--font-logo, 'Play', sans-serif); font-size: 20px; font-weight: 700; letter-spacing: .04em; color: var(--font-color-ligth); text-decoration: none; }
    .dot { margin-left: 2px; color: var(--secondary-color); }
    .btn-pill { display: inline-flex; align-items: center; justify-content: center; height: 40px; padding: 0 20px; border-radius: 999px; background: var(--surface); color: var(--primary-color); font-family: var(--font-display); font-size: 14px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; text-decoration: none; transition: background-color 120ms ease-out; }
    .btn-pill:hover { background: var(--primary-soft); }
    .wordmark:focus-visible, .btn-pill:focus-visible { outline: 3px solid var(--secondary-color); outline-offset: 3px; }
    @media (prefers-reduced-motion: reduce) { .btn-pill { transition: none; } }
  `
})
export class PublicHeaderComponent {
  protected readonly loggedIn = toSignal(inject(SessionService).userLoginOn, { initialValue: false });
}

@Component({
  selector: 'app-public-footer',
  standalone: true,
  template: `<footer class="pub-foot"><p><span>© {{ year }} · Equipo Gesfut</span><span>gesfut.site</span></p></footer>`,
  styles: `
    :host { display: block; margin-top: auto; }
    .pub-foot { border-top: 1px solid var(--line); background: var(--surface); }
    p { display: flex; align-items: center; justify-content: space-between; gap: 16px; width: min(1200px, calc(100% - 48px)); height: 56px; margin: 0 auto; font-size: 13px; color: var(--muted); }
  `
})
export class PublicFooterComponent {
  readonly year = new Date().getFullYear();
}
