import { Component, HostListener, Injector, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { HeaderComponent } from "./shared/header/header.component";
import { PwaStatusComponent } from './shared/pwa-status/pwa-status.component';
import { AdminSidebarComponent, AdminTopbarComponent } from './shared/admin-shell/admin-shell.component';
import { FooterComponent } from "./shared/footer/footer.component";
import { PwaService } from './core/services/pwa.service';
import { SessionService } from './core/services/manager/session.service';
import { applyAccountSwitchReload, ME_NETWORK_MESSAGE, readSessionAccount, sessionAccountChanged, sessionAccountHash } from './core/utils/session-account';

@Component({
    selector: 'app-root',
    imports: [HeaderComponent, FooterComponent, RouterOutlet, PwaStatusComponent, AdminSidebarComponent, AdminTopbarComponent],
    host: { '[class.admin-frame]': 'isAdminRoute' },
    templateUrl: './app.component.html',
    styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'gesfut-front';
  /** Aviso no bloqueante si otra pestaña inicio sesion con otra cuenta. No recarga solo. */
  accountSwitchNotice = false;
  private reloadBusy = false;
  private readonly sessionService = inject(SessionService);
  private readonly injector = inject(Injector);
  /** Pulido bundle (M1): app-pwa-status llega en lazy; PwaService se instancia al arrancar para no perder beforeinstallprompt con red lenta. */
  private readonly pwa = inject(PwaService);
  private readonly router = inject(Router);
  /** Pulido bundle: AlertService se pide recien al primer aviso y sale del bundle inicial. */
  private errorAlert(message: string): void { void import('./core/services/alert.service').then(m => this.injector.get(m.AlertService).errorAlert(message)); }
  /** D1: rutas /admin/** usan el cascarón de desktop (sidebar + barra) a partir de 1024 px. */
  isAdminRoute = isAdminPathname();

  /** Plan 22/10 #10: "Saltar al contenido" mueve el foco al contenido sin tocar la URL ni el router. */
  skipToContent(event: Event): void {
    event.preventDefault();
    const main = document.getElementById('main-content');
    main?.focus();
    main?.scrollIntoView();
  }

  ngOnInit(): void {
    this.isAdminRoute = isAdminPathname();
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) this.isAdminRoute = isAdminUrl(event.urlAfterRedirects);
    });
    window.addEventListener('popstate', (event: PopStateEvent) => {
      if (event.state) {
        window.location.reload();
      }
    });
    this.checkAccountSwitch();
  }

  @HostListener('window:focus')
  @HostListener('document:visibilitychange')
  onSessionAccountCheck(): void {
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    this.checkAccountSwitch();
  }

  private checkAccountSwitch(): void {
    if (this.accountSwitchNotice) return;
    try {
      const shared = readSessionAccount(typeof localStorage !== 'undefined' ? localStorage : null);
      void sessionAccountHash(sessionStorage.getItem('email')).then((ui) => {
        if (this.accountSwitchNotice) return;
        if (sessionAccountChanged(ui, shared)) this.accountSwitchNotice = true;
      }).catch(() => { /* sin hash */ });
    } catch { /* sin storage */ }
  }

  reloadAfterAccountSwitch(): void {
    if (this.reloadBusy) return;
    this.reloadBusy = true;
    const session = typeof sessionStorage !== 'undefined' ? sessionStorage : null;
    const local = typeof localStorage !== 'undefined' ? localStorage : null;
    if (!session || !local) {
      this.reloadBusy = false;
      this.errorAlert(ME_NETWORK_MESSAGE);
      return;
    }
    void applyAccountSwitchReload({
      fetchMe: async () => {
        try {
          const body = await firstValueFrom(this.sessionService.getCurrentUser());
          return { status: 200, body };
        } catch (err) {
          if (err instanceof HttpErrorResponse) {
            return { status: err.status || 0, body: null };
          }
          throw err;
        }
      },
      session,
      local,
    }).then((outcome) => {
      if (outcome === 'updated') {
        this.accountSwitchNotice = false;
        // Identidad y role ya estan en sessionStorage: recargar no rebota en /admin.
        window.location.reload();
        return;
      }
      if (outcome === 'unauthorized') {
        this.sessionService.expireSession();
        return;
      }
      this.errorAlert(ME_NETWORK_MESSAGE);
    }).catch(() => {
      this.errorAlert(ME_NETWORK_MESSAGE);
    }).finally(() => {
      this.reloadBusy = false;
    });
  }
}

function isAdminUrl(url: string): boolean { return /^\/admin(\/|$|\?|#)/.test(url || ''); }

function isAdminPathname(): boolean {
  const path = typeof window !== 'undefined' && window.location ? window.location.pathname : '';
  return isAdminUrl(path);
}
