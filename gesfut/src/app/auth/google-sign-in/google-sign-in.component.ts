import { Component, ElementRef, HostListener, Input, NgZone, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/manager/auth.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { environment } from '../../../enviroments/environment';
import { SKIP_CONNECTION_BANNER } from '../../core/interceptors/pwa-connection.interceptor';
import { NETWORK_ERROR, TOO_MANY_ATTEMPTS } from '../auth-messages';

/** Script oficial de Google Identity Services. */
export const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';
export const GOOGLE_LOGIN_GENERIC_ERROR = 'No pudimos ingresar con Google. Probá de nuevo o usá tu email y contraseña.';

let gisScript: Promise<void> | null = null;

/** Carga el script de GIS una sola vez (si falla, se puede reintentar en la próxima pantalla). */
export function loadGisScript(doc: Document = document): Promise<void> {
  const w = doc.defaultView as any;
  if (w?.google?.accounts?.id) return Promise.resolve();
  if (gisScript) return gisScript;
  gisScript = new Promise<void>((resolve, reject) => {
    const s = doc.createElement('script');
    s.src = GIS_SCRIPT_URL;
    s.async = true;
    s.defer = true;
    s.onload = () => resolve();
    s.onerror = () => { gisScript = null; s.remove(); reject(new Error('gis')); };
    doc.head.appendChild(s);
  });
  return gisScript;
}

/** Lee el email del ID token solo para separar datos locales por cuenta (igual que el login normal). No valida nada: valida el back. */
export function emailFromCredential(credential: string): string {
  try {
    const part = credential.split('.')[1] ?? '';
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '='));
    const email = JSON.parse(json)?.email;
    return typeof email === 'string' ? email.trim().toLowerCase() : '';
  } catch { return ''; }
}

/** Ancho del botón oficial: el del contenedor (como los botones del formulario), dentro del rango que acepta GIS (200–400 px). */
export function gisButtonWidth(containerWidth: number): number {
  if (!Number.isFinite(containerWidth) || containerWidth <= 0) return 320;
  return Math.round(Math.min(400, Math.max(200, containerWidth)));
}

/**
 * Botón oficial de Google (google.accounts.id.renderButton) arriba del formulario, con un separador «o».
 * El client ID sale de GET /api/v1/auth/google/config; si responde 404 o error, no se muestra nada (ni botón ni separador).
 */
@Component({
  selector: 'app-google-sign-in',
  standalone: true,
  template: `
    @if (enabled) {
      <div class="google-sign-in" [class.is-bottom]="placement === 'bottom'" [attr.aria-busy]="busy">
        @if (placement === 'bottom') {
          <div class="google-sign-in__divider" role="separator" aria-label="o"><span>o</span></div>
        }
        <div class="google-sign-in__slot" [class.is-busy]="busy">
          <div #button class="google-sign-in__button" [attr.inert]="busy ? '' : null"></div>
          @if (busy) {
            <p class="google-sign-in__status" role="status">{{ signup ? 'Creando tu cuenta con Google…' : 'Ingresando con Google…' }}</p>
          }
        </div>
        @if (error) {
          <div class="form-alert" role="alert">
            <p class="error">{{ error }}</p>
          </div>
        }
        <p class="google-sign-in__terms">Al continuar con Google aceptás los <a href="/terminos" target="_blank" rel="noopener noreferrer">Términos y Condiciones</a> y la <a href="/privacidad" target="_blank" rel="noopener noreferrer">Política de Privacidad</a>.</p>
        @if (placement !== 'bottom') {
          <div class="google-sign-in__divider" role="separator" aria-label="o"><span>o</span></div>
        }
      </div>
    }
  `,
  styles: [`
    :host { display: block; width: 100%; }
    .google-sign-in { display: flex; flex-direction: column; gap: 12px; width: 100%; }
    .google-sign-in__slot { position: relative; width: 100%; min-height: 44px; }
    .google-sign-in__button { display: flex; justify-content: center; width: 100%; min-height: 44px; }
    .google-sign-in__slot.is-busy .google-sign-in__button { opacity: .6; pointer-events: none; cursor: not-allowed; }
    .google-sign-in__status { margin: 6px 0 0; font-size: 1.3rem; color: var(--muted); text-align: center; }
    .google-sign-in__terms { margin: 0; font-size: 1.3rem; line-height: 1.45; color: var(--muted); text-align: center; overflow-wrap: anywhere; }
    .google-sign-in__terms a { color: var(--primary-color); text-decoration: underline; }
    .form-alert { width: 100%; }
    .form-alert .error { margin: 0; }
    .google-sign-in__divider { display: flex; align-items: center; gap: 12px; margin: 4px 0; color: var(--muted); font-size: 1.4rem; }
    .google-sign-in__divider::before, .google-sign-in__divider::after { content: ''; flex: 1 1 auto; height: 1px; background: var(--line); }
    /* D3 (desktop): separador arriba y botón de GIS como secundario de marca (borde verde); términos alineados a la izquierda. */
    .google-sign-in.is-bottom { gap: 0; margin-top: 24px; }
    .is-bottom .google-sign-in__divider { margin: 0 0 16px; font-weight: 500; }
    .is-bottom .google-sign-in__divider span { padding: 0 12px; }
    .is-bottom .google-sign-in__button { align-items: center; min-height: 48px; overflow: hidden; border: 1.5px solid var(--primary-color); border-radius: 10px; background: var(--surface); }
    .is-bottom .google-sign-in__status { text-align: left; }
    .is-bottom .form-alert { margin-top: 12px; }
    .is-bottom .google-sign-in__terms { margin-top: 14px; font-size: 13px; text-align: left; }
    .is-bottom .google-sign-in__terms a { font-weight: 600; text-underline-offset: 2px; }
  `],
})
export class GoogleSignInComponent implements OnInit, OnDestroy {
  /** true en /auth/signup: el botón oficial usa el texto signup_with (en login, signin_with). El aviso de términos se muestra en las dos pantallas: el back guarda acceptedTermsAt también si el alta sale del botón del login. */
  @Input() signup = false;
  /** 'bottom' (desktop, D3): el botón va debajo del formulario con el separador «o» arriba. 'top' (mobile): como siempre. */
  @Input() placement: 'top' | 'bottom' = 'top';
  @ViewChild('button') set buttonRef(ref: ElementRef<HTMLElement> | undefined) {
    this.buttonEl = ref?.nativeElement;
    this.render();
  }

  protected enabled = false;
  protected busy = false;
  protected error = '';
  private clientId = '';
  private buttonEl?: HTMLElement;
  private initialized = false;
  private renderedWidth = 0;
  private destroyed = false;
  private resizeTimer: ReturnType<typeof setTimeout> | null = null;

  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private dashboardService = inject(DashboardService);
  private router = inject(Router);
  private zone = inject(NgZone);

  ngOnInit(): void {
    if (typeof document === 'undefined') return;
    this.http.get<{ clientId?: string }>(`${environment.apiUrl}/auth/google/config`, { context: new HttpContext().set(SKIP_CONNECTION_BANNER, true) }).subscribe({
      next: (cfg) => {
        const id = typeof cfg?.clientId === 'string' ? cfg.clientId.trim() : '';
        if (!id || this.destroyed) return;
        loadGisScript().then(() => {
          if (this.destroyed) return;
          this.clientId = id;
          this.enabled = true;
          this.render();
        }).catch(() => { /* sin GIS (bloqueado u offline): no se muestra nada */ });
      },
      error: () => { /* 404 = login con Google apagado: no se muestra nada */ },
    });
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    if (this.resizeTimer) clearTimeout(this.resizeTimer);
  }

  /** Mobile/desktop: si cambia el ancho del formulario, se vuelve a dibujar el botón a ancho completo. */
  @HostListener('window:resize')
  onResize(): void {
    if (this.resizeTimer) clearTimeout(this.resizeTimer);
    this.resizeTimer = setTimeout(() => this.render(), 150);
  }

  private render(): void {
    const gid = (window as any).google?.accounts?.id;
    if (!this.enabled || !this.buttonEl || !gid || this.destroyed) return;
    if (!this.initialized) {
      this.initialized = true;
      gid.initialize({
        client_id: this.clientId,
        callback: (r: { credential?: string }) => this.zone.run(() => this.onCredential(r?.credential)),
        ux_mode: 'popup',
        auto_select: false,
        cancel_on_tap_outside: true,
        context: this.signup ? 'signup' : 'signin',
      });
    }
    const width = gisButtonWidth(this.buttonEl.clientWidth);
    if (width === this.renderedWidth) return;
    this.renderedWidth = width;
    this.buttonEl.replaceChildren();
    gid.renderButton(this.buttonEl, {
      type: 'standard',
      theme: 'outline',
      size: 'large',
      // Rectangular: los botones del formulario (.base-button) tienen esquinas apenas redondeadas, no forma de píldora.
      shape: 'rectangular',
      text: this.signup ? 'signup_with' : 'signin_with',
      logo_alignment: 'left',
      locale: 'es-419',
      width,
    });
  }

  private onCredential(credential?: string): void {
    if (!credential || this.busy) return;
    this.busy = true;
    this.error = '';
    this.authService.loginWithGoogle(credential, emailFromCredential(credential)).subscribe({
      next: () => {
        this.busy = false;
        this.dashboardService.setActiveDashboardAdminComponent('dashboard');
        this.router.navigate(['/admin']);
      },
      error: (error: HttpErrorResponse) => {
        this.busy = false;
        const server = typeof error?.error?.error === 'string' ? error.error.error.trim() : '';
        this.error = !error || error.status === 0 ? NETWORK_ERROR
          : error.status === 429 ? TOO_MANY_ATTEMPTS
          : server || GOOGLE_LOGIN_GENERIC_ERROR;
      },
    });
  }
}
