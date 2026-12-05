import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { PwaService } from '../../core/services/pwa.service';

function isHomeUrl(url: string): boolean {
  const path = url.split('?')[0].split('#')[0];
  return path === '/';
}

@Component({
  selector: 'app-pwa-status',
  standalone: true,
  host: {
    '[attr.data-worker-enabled]': 'pwa.workerEnabled()',
    '[attr.data-worker-ready]': 'pwa.workerReady()'
  },
  template: `
    @if (!pwa.online()) {
      <div class="connection-notice" role="status">Sin conexión. Para consultar datos actuales o guardar cambios, volvé a conectarte.</div>
    } @else if (pwa.serverUnavailable()) {
      <div class="connection-notice" role="status">No se pudo conectar con el servidor. Para consultar datos actuales o guardar cambios, necesitás conexión.</div>
    }
    @if (showInstallToast()) {
      <aside class="install-toast" aria-label="Instalar Gesfut">
        <div class="install-toast-bar">
          <p class="install-toast-title">Instalar app</p>
          <button type="button" class="close-notice" aria-label="Cerrar aviso" (click)="pwa.dismissInstallNotice()">&times;</button>
        </div>
        <div class="install-toast-body">
          @if (showInstallButton()) {
            <p>Podés instalar Gesfut en este dispositivo.</p>
            <button type="button" class="button-secondary install-button" (click)="pwa.install()" [disabled]="pwa.installing()">{{ pwa.installing() ? 'Instalando…' : 'Instalar' }}</button>
          } @else if (showIosHelp()) {
            <p>Para instalar Gesfut en iPhone o iPad: tocá Compartir y elegí «Agregar a pantalla de inicio».</p>
          } @else {
            <p role="status">{{ pwa.message() }}</p>
          }
        </div>
      </aside>
    }
    @if (pwa.updateAvailable() || pwa.reloadRequired()) {
      <aside class="pwa-actions" aria-label="Actualizaciones de Gesfut">
        <p>Hay una actualización. Guardá tus cambios antes de recargar.</p>
        <button type="button" (click)="pwa.update()">Actualizar Gesfut</button>
      </aside>
    }
  `,
  styles: `
    .connection-notice, .pwa-actions { padding: 12px 16px; font-size: 1.4rem; line-height: 1.5; }
    .connection-notice { background: var(--terciary-color); color: var(--font-color-dark); }
    .pwa-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 12px; background: var(--bg-color); border-bottom: 1px solid var(--primary-color); }
    .pwa-actions p { max-width: 65ch; margin: 0; }
    .pwa-actions button { min-height: 44px; padding: 10px 16px; border: 1px solid var(--primary-color); border-radius: 5px; background: var(--primary-color); color: var(--font-color-ligth); font: inherit; cursor: pointer; }
    .pwa-actions button:disabled { opacity: .6; cursor: default; }

    /* Opción A: toast tipo tarjeta abajo a la derecha. Nunca franja full-width. */
    .install-toast {
      position: fixed;
      right: 48px;
      bottom: 88px;
      z-index: 50;
      box-sizing: border-box;
      width: 340px;
      max-width: calc(100vw - 32px);
      overflow: hidden;
      color: var(--ink);
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      box-shadow: 0 12px 32px oklch(.25 .03 154 / .12);
    }
    .install-toast-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      min-height: 44px;
      padding: 0 8px 0 16px;
      background: var(--primary-color);
      color: var(--font-color-ligth);
    }
    .install-toast-title {
      margin: 0;
      font-size: 1.2rem;
      font-weight: 700;
      letter-spacing: .08em;
      text-transform: uppercase;
    }
    .close-notice {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex: 0 0 auto;
      width: 44px;
      height: 44px;
      padding: 0;
      border: 0;
      border-radius: 10px;
      background: transparent;
      color: var(--font-color-ligth);
      font: inherit;
      font-size: 2.4rem;
      line-height: 1;
      cursor: pointer;
      opacity: .85;
    }
    .close-notice:hover { opacity: 1; }
    .install-toast-body {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 14px 16px 16px;
    }
    .install-toast-body p {
      flex: 1 1 auto;
      min-width: 0;
      margin: 0;
      color: var(--muted);
      font-size: 1.4rem;
      line-height: 1.4;
      overflow-wrap: anywhere;
    }
    .install-button { flex: 0 0 auto; min-height: 44px; padding: 0 14px; font-family: inherit; }
    .install-button:disabled { opacity: .6; cursor: default; }
    @media (max-width: 599px) {
      .install-toast { left: 16px; right: 16px; bottom: 16px; width: auto; max-width: none; }
    }
  `
})
export class PwaStatusComponent {
  readonly pwa = inject(PwaService);
  private readonly router = inject(Router);
  /** Parte de la URL actual si la primera navegacion ya termino (con el chunk diferido el componente nace despues y el Toast A debe salir en el primer paint). Antes del primer NavigationEnd router.url vale '/' aunque se vaya a otra ruta: ahi arranca en false y lo fija el NavigationEnd. */
  protected readonly isHomeRoute = signal(this.router.navigated && isHomeUrl(this.router.url));

  constructor() {
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      takeUntilDestroyed()
    ).subscribe(event => this.isHomeRoute.set(isHomeUrl(event.urlAfterRedirects)));
  }

  protected showInstallButton(): boolean { return this.pwa.installAvailable() || this.pwa.installing(); }
  protected showIosHelp(): boolean { return this.pwa.iosInstallHelp(); }
  protected showInstallToast(): boolean {
    if (this.pwa.standalone() || this.pwa.installNoticeDismissed() || !this.isHomeRoute()) return false;
    return this.showInstallButton() || this.showIosHelp() || this.pwa.message() !== '';
  }
}
