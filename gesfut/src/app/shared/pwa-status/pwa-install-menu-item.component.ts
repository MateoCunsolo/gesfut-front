import { Component, Input, inject, signal } from '@angular/core';
import { PwaService } from '../../core/services/pwa.service';

/**
 * Ítem «Instalar app» para el menú de usuario (opción B).
 * En 8528749 vive en `app-user`, entre «Cambiar contraseña» y «Cerrar sesión».
 * Cuando se integre D1: importar este componente en el menú del avatar del cascarón
 * (barra superior) y colocarlo en el mismo lugar. La visibilidad la resuelve
 * `PwaService.canOfferInstall()` y no depende de `gesfut.pwaHintDismissed`.
 */
@Component({
  selector: 'app-pwa-install-menu-item',
  standalone: true,
  template: `
    @if (pwa.canOfferInstall()) {
      <button type="button" class="pwa-install-item" [attr.role]="menuItem ? 'menuitem' : null" (click)="onInstall($event)" [disabled]="pwa.installing()" [attr.aria-expanded]="iosHelpOpen() || null" [attr.aria-haspopup]="pwa.iosInstallHelp() && !pwa.installAvailable() ? 'dialog' : null">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12"/><path d="M8 11l4 4 4-4"/><path d="M5 21h14"/></svg>
        <span>{{ pwa.installing() ? 'Instalando…' : 'Instalar app' }}</span>
      </button>
      @if (iosHelpOpen()) {
        <div class="pwa-ios-help" role="dialog" aria-label="Cómo instalar Gesfut">
          <p>Para instalar Gesfut en iPhone o iPad: tocá Compartir y elegí «Agregar a pantalla de inicio».</p>
          <button type="button" class="pwa-ios-close" aria-label="Cerrar aviso" (click)="closeIosHelp($event)">&times;</button>
        </div>
      }
      @if (pwa.message() && !iosHelpOpen()) {
        <p class="pwa-install-msg" role="status">{{ pwa.message() }}</p>
      }
    }
  `,
  styles: `
    :host { display: contents; }
    .pwa-install-item {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      min-height: var(--menu-item-h, 48px);
      padding: var(--menu-item-pad, 10px 12px);
      border: 0;
      border-radius: var(--menu-item-radius, 8px);
      background: transparent;
      color: var(--ink);
      font-size: var(--menu-item-fs, 1.4rem);
      font-weight: var(--menu-item-fw, inherit);
      text-align: left;
      cursor: pointer;
    }
    .pwa-install-item:hover { background: var(--primary-soft); }
    .pwa-install-item:focus-visible { background: var(--menu-item-focus-bg, transparent); }
    .pwa-install-item:disabled { opacity: .6; cursor: default; }
    .pwa-install-item svg { flex: 0 0 20px; color: var(--primary-color); }
    .pwa-ios-help {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      margin: 4px 4px 8px;
      padding: 8px 8px 8px 12px;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 10px;
    }
    .pwa-ios-help p {
      flex: 1 1 auto;
      min-width: 0;
      margin: 0;
      color: var(--muted);
      font-size: 1.3rem;
      line-height: 1.4;
      overflow-wrap: anywhere;
    }
    .pwa-ios-close {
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
      color: var(--ink);
      font: inherit;
      font-size: 2.4rem;
      line-height: 1;
      cursor: pointer;
    }
    .pwa-install-msg {
      margin: 0 12px 8px;
      color: var(--muted);
      font-size: 1.3rem;
      line-height: 1.4;
      overflow-wrap: anywhere;
    }
  `
})
export class PwaInstallMenuItemComponent {
  /** true cuando el menu padre es role="menu" (topbar de desktop): el boton pasa a ser un menuitem. */
  @Input() menuItem = false;
  readonly pwa = inject(PwaService);
  protected readonly iosHelpOpen = signal(false);

  onInstall(event: Event): void {
    event.stopPropagation();
    if (this.pwa.installAvailable() || this.pwa.installing()) {
      this.iosHelpOpen.set(false);
      void this.pwa.install();
      return;
    }
    if (this.pwa.iosInstallHelp()) this.iosHelpOpen.update(open => !open);
  }

  closeIosHelp(event: Event): void {
    event.stopPropagation();
    this.iosHelpOpen.set(false);
  }
}
