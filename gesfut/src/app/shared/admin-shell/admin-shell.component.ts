import { Component, DestroyRef, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { DashboardService } from '../../core/services/dashboard.service';
import { TournamentService } from '../../core/services/tournament/tournament.service';
import { SessionService } from '../../core/services/manager/session.service';
import { TeamResponse } from '../../core/models/teamResponse';
import { PwaInstallMenuItemComponent } from '../pwa-status/pwa-install-menu-item.component';

/**
 * D1 (desktop): cascaron del admin a partir de 1024 px. Sidebar fija + barra de trabajo.
 * Por debajo de 1024 estos componentes no se muestran y queda la plantilla mobile.
 */
type MainItem = 'panel' | 'torneos' | 'equipos' | 'ayuda';
type TournamentItem = 'inicio' | 'equipos' | 'fixture' | 'tabla' | 'premios' | 'compartir';

const ADMIN_TITLES: Record<string, string> = {
  'dashboard': 'Panel',
  'list-tournaments': 'Mis torneos',
  'create-tournament': 'Crear torneo',
  'list-teams': 'Mis equipos',
  'create-team': 'Crear equipo',
  'lasts-matches': 'Equipos'
};

/** Estado compartido por la sidebar y la barra: ruta, seccion activa y torneo abierto. */
function adminShellState() {
  const router = inject(Router);
  const dashboard = inject(DashboardService);
  const url = signal(router.url);
  router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd), takeUntilDestroyed(inject(DestroyRef)))
    .subscribe(e => url.set(e.urlAfterRedirects));
  const path = computed(() => url().split(/[?#]/)[0]);
  const adminSection = toSignal(dashboard.activeDashboardAdminComponent$, { initialValue: 'dashboard' });
  const tournamentSection = toSignal(dashboard.activeTournamentComponent$, { initialValue: 'dashboard' });
  const hasCalendar = toSignal(dashboard.haveParticipants$, { initialValue: false });
  const tournamentName = toSignal(dashboard.getNameTournament$, { initialValue: '' });
  const tournamentCode = computed(() => {
    const m = path().match(/^\/admin\/tournaments\/([^/]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  });
  return { router, dashboard, path, adminSection, tournamentSection, hasCalendar, tournamentName, tournamentCode };
}

@Component({
  selector: 'app-admin-sidebar',
  standalone: true,
  template: `
    <svg class="pitch" viewBox="0 0 680 1050" fill="none" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice"><g stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><rect x="24" y="24" width="632" height="1002"/><line x1="24" y1="525" x2="656" y2="525"/><circle cx="340" cy="525" r="91.5"/><circle cx="340" cy="525" r="4" fill="currentColor" stroke="none"/><path d="M138.4 24v165h403.2V24"/><path d="M248.4 24v55h183.2V24"/><path d="M138.4 1026V861h403.2v165"/><path d="M248.4 1026v-55h183.2v55"/><circle cx="340" cy="134" r="4" fill="currentColor" stroke="none"/><circle cx="340" cy="916" r="4" fill="currentColor" stroke="none"/><path d="M273.2 189A91.5 91.5 0 0 0 406.8 189"/><path d="M273.2 861A91.5 91.5 0 0 1 406.8 861"/></g></svg>
    <button type="button" class="wordmark" (click)="goMain('panel')" aria-label="Gesfut, ir al Panel">GESFUT<span class="brand-dot" aria-hidden="true"></span></button>
    <nav class="side-nav" aria-label="Menú del organizador">
      @for (item of mainItems; track item.id) {
        <button type="button" class="side-item" [class.active]="activeMain() === item.id" [attr.aria-current]="activeMain() === item.id ? 'page' : null" (click)="goMain(item.id)">
          <svg class="side-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
            @switch (item.id) {
              @case ('panel') { <rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/> }
              @case ('torneos') { <path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M16 6h2.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 6H5.5a2.5 2.5 0 0 0 0 5H8"/><path d="M12 13v3"/><path d="M9 20h6"/><path d="M10 17h4"/> }
              @case ('equipos') { <circle cx="9" cy="8" r="3"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 19a5 5 0 0 0 5-5"/> }
              @case ('ayuda') { <circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.4 2.3c-.7.4-1.4 1-1.4 2"/><circle cx="12" cy="17" r=".8" fill="currentColor" stroke="none"/> }
            }
          </svg><span>{{ item.label }}</span>
        </button>
      }
    </nav>
    @if (s.tournamentCode()) {
      <section class="tournament-block" aria-labelledby="side-tournament-kicker">
        <p class="kicker" id="side-tournament-kicker">Este torneo</p>
        <p class="tournament-name" [attr.title]="s.tournamentName() || null">{{ s.tournamentName() || 'Torneo' }}</p>
        <nav class="side-nav sub" aria-label="Secciones de este torneo">
          @for (item of tournamentItems; track item.id) {
            @if (item.needsCalendar && !s.hasCalendar()) {
              <button type="button" class="side-item muted" aria-disabled="true" title="Se habilita cuando generes el calendario">{{ item.label }}</button>
            } @else if (resultLock()) {
              <button type="button" class="side-item muted" [class.active]="activeTournament() === item.id" aria-disabled="true" title="Guardá o descartá el resultado para salir">{{ item.label }}</button>
            } @else {
              <button type="button" class="side-item" [class.active]="activeTournament() === item.id" [attr.aria-current]="activeTournament() === item.id ? 'page' : null" (click)="goTournament(item.id)">{{ item.label }}</button>
            }
          }
          @if (!s.hasCalendar()) {
            <button type="button" class="side-item muted" aria-disabled="true" title="Se habilita cuando generes el calendario">Compartir</button>
          } @else if (resultLock()) {
            <button type="button" class="side-item muted" aria-disabled="true" title="Guardá o descartá el resultado para salir">Compartir</button>
          } @else {
            <button type="button" class="side-item" [class.active]="activeTournament() === 'compartir'" [attr.aria-current]="activeTournament() === 'compartir' ? 'page' : null" (click)="share()">Compartir</button>
          }
        </nav>
      </section>
    }
    <div class="side-foot"><button type="button" class="side-item foot" (click)="logout()">Cerrar sesión</button></div>
  `,
  styles: `
    :host { display: none; }
    @media (min-width: 1024px) {
      :host { position: sticky; top: 0; z-index: 20; align-self: flex-start; display: flex; flex-direction: column; flex: 0 0 var(--admin-sidebar-w, 220px); width: var(--admin-sidebar-w, 220px); height: 100dvh; overflow-y: auto; overflow-x: hidden; padding: 20px 16px 16px; box-sizing: border-box; background: var(--primary-color); color: var(--font-color-ligth); isolation: isolate; }
    }
    .pitch { position: absolute; inset: 0; width: 100%; height: 100%; color: var(--font-color-ligth); opacity: .08; pointer-events: none; z-index: -1; }
    .wordmark { align-self: flex-start; display: inline-flex; align-items: center; gap: 4px; min-height: 44px; padding: 0 8px; margin-bottom: 20px; border: 0; border-radius: var(--radius-sm, 8px); background: transparent; color: var(--surface); font-family: var(--font-logo, 'Play', sans-serif); font-size: 22px; font-weight: 700; letter-spacing: .02em; cursor: pointer; }
    .brand-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--secondary-color); }
    .side-nav { display: flex; flex-direction: column; gap: 4px; }
    .side-item { position: relative; display: flex; align-items: center; gap: 8px; width: 100%; min-height: 44px; padding: 0 12px; border: 0; border-radius: var(--radius-sm, 8px); background: transparent; color: color-mix(in srgb, var(--font-color-ligth) 85%, transparent); font-family: 'Barlow Condensed', var(--font-type-primary); font-size: 14px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; text-align: left; cursor: pointer; transition: background-color 120ms ease-out; }
    .side-icon { flex: 0 0 20px; }
    .side-item:hover:not(.active):not(.muted) { background: color-mix(in srgb, var(--surface) 12%, transparent); }
    .side-item.active { background: var(--primary-soft); color: var(--primary-color); box-shadow: inset 3px 0 0 var(--terciary-color); }
    .side-item:focus-visible, .wordmark:focus-visible { outline: 3px solid var(--secondary-color); outline-offset: 3px; }
    .side-item.muted { color: color-mix(in srgb, var(--font-color-ligth) 55%, transparent); cursor: default; }
    .tournament-block { margin-top: 24px; padding-top: 16px; border-top: 1px solid color-mix(in srgb, var(--font-color-ligth) 16%, transparent); }
    .kicker { margin: 0; padding: 0 12px 6px; font-family: 'Barlow Condensed', var(--font-type-primary); font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: color-mix(in srgb, var(--font-color-ligth) 60%, transparent); }
    .tournament-name { margin: 0; padding: 0 12px 8px; font-family: 'Barlow Condensed', var(--font-type-primary); font-size: 16px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: var(--surface); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sub .side-item { padding-left: 24px; }
    .side-foot { margin-top: auto; padding-top: 12px; border-top: 1px solid color-mix(in srgb, var(--font-color-ligth) 16%, transparent); }
    .side-item.foot { color: var(--font-color-ligth); }
    @media (min-width: 1440px) { .tournament-block { padding-top: 20px; } }
    @media (prefers-reduced-motion: reduce) { .side-item { transition: none; } }
  `
})
export class AdminSidebarComponent {
  protected readonly s = adminShellState();
  private readonly tournamentService = inject(TournamentService);
  private readonly session = inject(SessionService);

  readonly mainItems: { id: MainItem; label: string }[] = [
    { id: 'panel', label: 'Panel' },
    { id: 'torneos', label: 'Torneos' },
    { id: 'equipos', label: 'Equipos' },
    { id: 'ayuda', label: 'Ayuda' }
  ];
  readonly tournamentItems: { id: TournamentItem; label: string; needsCalendar: boolean }[] = [
    { id: 'inicio', label: 'Inicio', needsCalendar: false },
    { id: 'equipos', label: 'Equipos', needsCalendar: false },
    { id: 'fixture', label: 'Fixture', needsCalendar: true },
    { id: 'tabla', label: 'Tabla', needsCalendar: true },
    { id: 'premios', label: 'Premios', needsCalendar: true }
  ];

  protected readonly activeMain = computed<MainItem | null>(() => {
    const p = this.s.path();
    if (p === '/admin/faq') return 'ayuda';
    if (p !== '/admin' && p !== '/admin/') return null;
    const a = this.s.adminSection();
    if (a === 'list-tournaments' || a === 'create-tournament') return 'torneos';
    if (a === 'list-teams' || a === 'create-team' || a === 'lasts-matches') return 'equipos';
    return 'panel';
  });

  /** Como en mobile, que oculta la barra de secciones durante load-result: el editor no está al alcance del shell para reutilizar canLeave(). */
  protected readonly resultLock = computed(() => this.s.tournamentSection() === 'load-result');

  protected readonly activeTournament = computed<TournamentItem | null>(() => {
    switch (this.s.tournamentSection()) {
      case 'recap': case 'dashboard': return 'inicio';
      case 'initialize': case 'list-teams-tournament': case 'add-player': case 'create-team': return 'equipos';
      case 'match-days': case 'load-result': return 'fixture';
      case 'leaderboard': return 'tabla';
      case 'prizes': return 'premios';
      case 'share': return 'compartir';
      default: return null;
    }
  });

  goMain(item: MainItem): void {
    if (item === 'ayuda') { void this.s.router.navigateByUrl('/admin/faq'); return; }
    const component = item === 'torneos' ? 'list-tournaments' : item === 'equipos' ? 'list-teams' : 'dashboard';
    // Igual que el header: limpiar la preparacion en curso al salir al panel.
    this.tournamentService.setTeamsToInitTournament([]);
    this.tournamentService.setDateToInitTournament({ date: '', days: 0, minutes: 0 });
    this.tournamentService.setNewTeamToInitTournament({} as TeamResponse);
    this.s.dashboard.setActiveDashboardAdminComponent(component);
    const p = this.s.path();
    if (p !== '/admin' && p !== '/admin/') void this.s.router.navigateByUrl('/admin');
  }

  goTournament(item: TournamentItem): void {
    if (this.resultLock()) return;
    const withCalendar = this.s.hasCalendar();
    const target: Record<TournamentItem, string> = {
      inicio: withCalendar ? 'recap' : 'dashboard',
      equipos: withCalendar ? 'list-teams-tournament' : 'initialize',
      fixture: 'match-days',
      tabla: 'leaderboard',
      premios: 'prizes',
      compartir: 'share'
    };
    this.s.dashboard.setActiveTournamentComponent(target[item]);
  }

  /** Tanda 3a: «Compartir» abre su pantalla (link, código y vista previa); el diálogo rápido sigue en mobile y en el menú de usuario. */
  share(): void {
    if (this.resultLock()) return;
    this.s.dashboard.setActiveTournamentComponent('share');
  }

  logout(): Promise<void> { return logoutFrom(this.s.router, this.session); }
}

@Component({
  selector: 'app-admin-topbar',
  standalone: true,
  imports: [PwaInstallMenuItemComponent],
  template: `
    <div class="topbar">
      <span class="topbar-title">{{ title() }}</span>
      <div class="account">
        <button type="button" class="account-trigger" [class.on]="onPasswordPage()" aria-haspopup="menu" [attr.aria-expanded]="open()" aria-controls="admin-account-menu" (click)="toggle()" (keydown.arrowdown)="openFromKey($event)">
          <span class="avatar" aria-hidden="true">{{ initials() }}</span><span>Organizador</span><i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
        </button>
        @if (open()) {
          <div class="account-menu" id="admin-account-menu" role="menu" aria-label="Cuenta" (keydown)="onMenuKeydown($event)">
            <div class="menu-head">
              <span class="avatar" aria-hidden="true">{{ initials() }}</span>
              <p>Organizador@if (email()) {<span>{{ email() }}</span>}</p>
            </div>
            <div class="menu-line" role="separator"></div>
            <button type="button" role="menuitem" (click)="changePassword()">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>
              Cambiar contraseña
            </button>
            <app-pwa-install-menu-item [menuItem]="true" />
            <button type="button" role="menuitem" (click)="help()">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.4 2.3c-.7.4-1.4 1-1.4 2"/><circle cx="12" cy="17" r=".8" fill="currentColor" stroke="none"/></svg>
              Ayuda
            </button>
            <div class="menu-line" role="separator"></div>
            <button type="button" role="menuitem" class="exit" (click)="logout()">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>
              Cerrar sesión
            </button>
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    :host { display: none; }
    @media (min-width: 1024px) { :host { display: block; position: sticky; top: 0; z-index: 15; } }
    .topbar { display: flex; align-items: center; justify-content: space-between; gap: 16px; height: 64px; padding: 0 var(--admin-content-pad, 32px); background: var(--surface); border-bottom: 1px solid var(--line); box-sizing: border-box; }
    .topbar-title { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: 'Barlow Condensed', var(--font-type-primary); font-size: 2.2rem; font-weight: 700; letter-spacing: .02em; text-transform: uppercase; color: var(--ink); }
    .account { position: relative; flex: 0 0 auto; }
    .account-trigger { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 8px; border: 0; border-radius: 10px; background: transparent; color: var(--ink); font: inherit; font-size: 1.4rem; cursor: pointer; transition: background-color 120ms ease-out; }
    .account-trigger:hover { background: var(--primary-soft); }
    .account-trigger i { font-size: 1.1rem; color: var(--muted); }
    .account-trigger[aria-expanded="true"]:not(.on) { background: transparent; }
    .account-trigger.on { padding: 4px 12px 4px 4px; border-radius: 999px; background: color-mix(in srgb, var(--primary-color) 8%, transparent); box-shadow: inset 0 0 0 1.5px var(--primary-color); }
    .account-trigger.on .avatar { background: var(--primary-color); color: var(--surface); }
    .avatar { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 50%; background: var(--primary-soft); color: var(--primary-color); font-family: var(--font-display); font-size: 1.4rem; font-weight: 700; letter-spacing: .02em; }
    .account-menu { --menu-item-h: 40px; --menu-item-pad: 0 10px; --menu-item-fs: 1.5rem; --menu-item-fw: 500; --menu-item-radius: 6px; --menu-item-focus-bg: var(--primary-soft); position: absolute; right: 0; top: calc(100% + 10px); z-index: 30; width: 280px; max-width: calc(100vw - 32px); box-sizing: border-box; display: flex; flex-direction: column; padding: 8px; background: var(--surface); border: 1px solid var(--line); border-radius: 10px; box-shadow: 0 12px 40px oklch(.25 .025 154 / .14); }
    .menu-head { display: flex; align-items: center; gap: 10px; padding: 8px 10px 10px; }
    .menu-head p { min-width: 0; margin: 0; font-size: 1.4rem; font-weight: 600; line-height: 1.2; color: var(--ink); }
    .menu-head p span { display: block; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 1.2rem; font-weight: 500; color: var(--muted); }
    .menu-line { height: 1px; margin: 4px; background: var(--line); }
    .account-menu button { display: flex; align-items: center; gap: 10px; min-height: 40px; padding: 0 10px; border: 0; border-radius: 6px; background: transparent; color: var(--ink); font: inherit; font-size: 1.5rem; font-weight: 500; text-align: left; cursor: pointer; }
    .account-menu button svg { flex: 0 0 20px; color: var(--primary-color); }
    .account-menu button:hover, .account-menu button:focus-visible { background: var(--primary-soft); color: var(--primary-color); }
    .account-menu button.exit svg { color: var(--muted); }
    .account-menu button.exit:hover { background: color-mix(in srgb, var(--primary-color) 8%, transparent); color: var(--ink); }
    button:focus-visible { outline: 3px solid var(--secondary-color); outline-offset: 3px; }
  `
})
export class AdminTopbarComponent {
  protected readonly s = adminShellState();
  private readonly session = inject(SessionService);
  protected readonly open = signal(false);
  protected readonly email = signal('');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly user = toSignal(this.session.userData, { initialValue: { name: '', lastName: '', token: '', role: '' } });

  protected readonly title = computed(() => {
    const p = this.s.path();
    if (this.s.tournamentCode() && this.s.tournamentSection() === 'initialize') return 'Preparar calendario';
    if (this.s.tournamentCode()) return this.s.tournamentName() || 'Torneo';
    if (p === '/admin/faq') return 'Ayuda';
    if (p === '/admin/change-password') return 'Cambiar contraseña';
    return ADMIN_TITLES[this.s.adminSection()] ?? 'Panel';
  });

  protected readonly initials = computed(() => {
    const u = this.user();
    const letters = ((u.name || '').trim().charAt(0) + (u.lastName || '').trim().charAt(0)).toUpperCase();
    return letters || 'OR';
  });

  protected readonly onPasswordPage = computed(() => this.s.path() === '/admin/change-password');

  @HostListener('document:keydown.escape') onEscape(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.trigger()?.focus();
  }
  @HostListener('document:click', ['$event']) onDocClick(event: Event): void {
    if (this.open() && !(event.target as HTMLElement | null)?.closest('.account')) this.open.set(false);
  }

  private trigger(): HTMLElement | null { return this.host.nativeElement.querySelector('.account-trigger'); }
  private items(): HTMLElement[] { return Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.account-menu [role="menuitem"]:not(:disabled)')); }

  toggle(): void { this.open() ? this.open.set(false) : this.openMenu(false); }
  openFromKey(event: Event): void { event.preventDefault(); if (!this.open()) this.openMenu(true); else this.items()[0]?.focus(); }
  private openMenu(focusFirst: boolean): void {
    this.email.set(typeof sessionStorage !== 'undefined' ? (sessionStorage.getItem('email') ?? '') : '');
    this.open.set(true);
    if (focusFirst) setTimeout(() => this.items()[0]?.focus());
  }

  /** Flechas, Inicio y Fin mueven el foco entre los items; Tab cierra el menu y deja el foco en el boton (el Tab sigue desde ahi). */
  onMenuKeydown(event: KeyboardEvent): void {
    if (event.key === 'Tab') { this.open.set(false); this.trigger()?.focus(); return; }
    const items = this.items();
    if (!items.length) return;
    const i = items.indexOf(document.activeElement as HTMLElement);
    let next = -1;
    if (event.key === 'ArrowDown') next = (i + 1) % items.length;
    else if (event.key === 'ArrowUp') next = i <= 0 ? items.length - 1 : i - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = items.length - 1;
    if (next < 0) return;
    event.preventDefault();
    items[next].focus();
  }

  changePassword(): void { this.open.set(false); void this.s.router.navigateByUrl('/admin/change-password'); }
  help(): void { this.open.set(false); void this.s.router.navigateByUrl('/admin/faq'); }
  logout(): Promise<void> { this.open.set(false); return logoutFrom(this.s.router, this.session); }
}

/** Mismo cierre de sesion que el menu de usuario: el guard del editor puede cancelar la salida. */
async function logoutFrom(router: Router, session: SessionService): Promise<void> {
  session.loggingOut = true;
  try {
    if (await router.navigateByUrl('/')) {
      await session.revokeToken();
      session.clearUserSession();
    }
  } finally {
    session.loggingOut = false;
  }
}
