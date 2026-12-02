import { setLastTournament } from '../../core/utils/last-tournament';
import { ChangeDetectionStrategy, Component, EventEmitter, Output, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { AdminService } from '../../core/services/manager/admin.service';
import { TournamentService } from '../../core/services/tournament/tournament.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { TeamService } from '../../core/services/tournament/team.service';
import { AlertService } from '../../core/services/alert.service';
import { TeamRequest } from '../../core/models/teamRequest';
import { shareTournament, wasTournamentShared } from '../../core/utils/share-tournament';
import { readSetupTeamSelection } from '../../core/utils/setup-team-selection';
import { buildOnboardingSteps, countRealTeams, currentStepId, OnboardingStep, OnboardingStepId } from './onboarding-steps';

/** Plan 22/10 #7: equipos de ejemplo para probar sin cargar datos reales (5 jugadores c/u: capitán y arquero). */
export const SAMPLE_TEAMS: TeamRequest[] = [
  ['Ejemplo Leones', '#E53935'], ['Ejemplo Tigres', '#FB8C00'], ['Ejemplo Halcones', '#1E88E5'], ['Ejemplo Pumas', '#43A047'],
].map(([name, color], t) => ({
  name, color,
  players: ['Juan Perez', 'Luis Gomez', 'Pablo Diaz', 'Mario Ruiz', 'Diego Sosa'].map((p, i) => {
    const [first, last] = p.split(' ');
    return { name: first, lastName: last, isCaptain: i === 0, isGoalKeeper: i === 1, number: i + 1 };
  })
})) as TeamRequest[];

/**
 * Guía de primeros pasos (spec de orientación + D4).
 * Checklist según el estado real: torneo creado, equipos elegidos, calendario generado y link compartido.
 * Se oculta sola al completar todo, o a mano con "Ocultar guía". Solo usa los colores del tema.
 */
@Component({
  selector: 'app-onboarding-guide',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (visible()) {
      <section class="guide" aria-labelledby="guide-title">
        <div class="board-bar"><span>Primeros pasos</span></div>
        <header>
          <h2 id="guide-title">Armá tu primer torneo en 4 pasos</h2>
          <button type="button" class="text-action hide-top" (click)="hide()">Ocultar guía</button>
        </header>
        <ol>
          @for (s of steps(); track s.id; let i = $index) {
            <li [class.done]="s.done" [class.current]="isCurrent(s)" [class.wait]="isWait(s)">
              <span class="check" aria-hidden="true">@if (s.done) {✓} @else {{{ i + 1 }}}</span>
              <div class="body">
                <strong>{{ s.title }}</strong><span class="sr-only">{{ s.done ? '(hecho)' : isCurrent(s) ? '(actual)' : '(en espera)' }}</span>
                <small>{{ isWait(s) ? 'Se habilita cuando termines el paso anterior.' : s.help }}</small>
                @if (isCurrent(s)) {
                  <div class="actions">
                    @switch (s.id) {
                      @case ('tournament') {
                        <button type="button" class="base-button" (click)="go.emit('create-tournament')">Crear torneo</button>
                      }
                      @case ('teams') {
                        @if (pendingCode) {
                          <button type="button" class="base-button" (click)="openPrepare()">Elegir equipos</button>
                        }
                        <button type="button" class="button-secondary" (click)="go.emit('create-team')">Crear equipo</button>
                        <button type="button" class="button-secondary" [disabled]="loadingSamples()" (click)="loadSamples()">{{ loadingSamples() ? 'Cargando...' : 'Cargar 4 equipos de ejemplo' }}</button>
                      }
                      @case ('fixture') {
                        @if (pendingCode) {
                          <button type="button" class="base-button" (click)="openPrepare()">Generar calendario</button>
                        }
                      }
                      @case ('share') {
                        @if (shareCode) {
                          <button type="button" class="base-button" (click)="share()">Compartir torneo</button>
                        }
                      }
                    }
                  </div>
                }
              </div>
            </li>
          }
        </ol>
        <div class="guide-foot">
          <button type="button" class="text-action hide-foot" (click)="hide()">Ocultar guía</button>
        </div>
      </section>
    }
  `,
  styles: `
    .guide { margin: 0 0 20px; padding: 16px; border: 1px solid var(--line); border-radius: var(--radius, 14px); background: var(--surface); }
    .board-bar, .guide-foot { display: none; }
    header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 12px; flex-wrap: wrap; }
    h2 { font-size: 1.9rem; margin: 4px 0 0; color: var(--ink); }
    .text-action { flex: 0 0 auto; min-height: 44px; padding: 0 12px; border: 0; border-radius: 10px; background: transparent; color: var(--primary-color); font: inherit; font-size: 1.4rem; font-weight: 700; cursor: pointer; }
    .text-action:hover { background: var(--primary-soft); }
    .text-action:focus-visible, .actions button:focus-visible { outline: 3px solid var(--secondary-color); outline-offset: 3px; }
    ol { list-style: none; padding: 0; margin: 0; display: grid; gap: 0; }
    li { display: grid; grid-template-columns: 32px 1fr; gap: 12px; align-items: flex-start; padding: 10px 0; border-top: 1px solid var(--line); }
    li:first-child { border-top: 0; }
    .check { flex: 0 0 32px; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%; border: 1.5px solid var(--primary-color); color: var(--primary-color); font-weight: 700; }
    li.done .check, li.current .check { background: var(--primary-color); border-color: var(--primary-color); color: var(--surface); }
    li.wait .check { background: transparent; border-color: var(--line); color: var(--muted); }
    li.done, li.wait { color: var(--muted); }
    li.done strong, li.wait strong { color: inherit; text-decoration: none; }
    .body { display: grid; gap: 4px; min-width: 0; }
    strong { font-size: 1.5rem; color: var(--ink); }
    li.done strong, li.wait strong { color: inherit; }
    small { font-size: 1.3rem; color: var(--muted); }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
    @media (max-width: 599px) {
      header { flex-direction: column; align-items: flex-start; }
      .actions { flex-direction: column; }
      .actions .base-button, .actions .button-secondary { width: 100%; }
    }
    @media (min-width: 1024px) {
      .guide { margin: 0; padding: 0; overflow: hidden; box-shadow: 0 6px 24px oklch(.25 .025 154 / .10); }
      .board-bar { display: flex; align-items: center; height: 32px; padding: 0 16px; background: var(--primary-color); color: var(--surface); font-family: 'Barlow Condensed', var(--font-type-primary); font-weight: 700; font-size: 1.4rem; letter-spacing: .06em; text-transform: uppercase; }
      header { padding: 16px 16px 8px; margin: 0; }
      header .hide-top { display: none; }
      h2 { margin: 0; font-family: 'Barlow Condensed', var(--font-type-primary); font-weight: 800; font-size: 2.5rem; letter-spacing: .01em; }
      li { padding: 12px 16px; }
      .guide-foot { display: flex; justify-content: flex-end; padding: 8px 8px 12px; }
      .hide-foot { min-height: 36px; }
      .actions .base-button, .actions .button-secondary { width: auto; min-width: 16rem; }
    }
  `
})
export class OnboardingGuideComponent {
  static readonly HIDDEN_KEY = 'gesfut.guide.hidden';
  @Output() go = new EventEmitter<string>();
  @Output() visibilityChange = new EventEmitter<boolean>();
  private admin = inject(AdminService);
  private tournaments = inject(TournamentService);
  private dashboard = inject(DashboardService);
  private router = inject(Router);
  private teamService = inject(TeamService);
  private alert = inject(AlertService);
  readonly loadingSamples = signal(false);
  readonly steps = signal<OnboardingStep[]>([]);
  readonly visible = signal(false);
  readonly currentId = signal<OnboardingStepId | null>(null);
  pendingCode = '';
  private pendingName = '';
  shareCode = '';

  ngOnInit(): void {
    if (this.isHidden()) {
      this.visible.set(false);
      this.visibilityChange.emit(false);
      return;
    }
    this.refresh();
  }

  refresh(): void {
    if (this.isHidden()) {
      this.visible.set(false);
      this.visibilityChange.emit(false);
      return;
    }
    forkJoin({ teams: this.admin.getTeams(), list: this.tournaments.getTournamentShortList() }).subscribe({
      next: ({ teams, list }) => {
        const realTeams = countRealTeams(teams);
        const pending = (list ?? []).find(t => !t.haveParticipants);
        this.pendingCode = pending?.code ?? '';
        this.pendingName = pending?.name ?? '';
        const withFixture = (list ?? []).find(t => t.haveParticipants);
        this.shareCode = withFixture?.code ?? '';
        const selectedForPending = this.countSelectedForPending(this.pendingCode);
        const sharedCodes = new Set((list ?? []).filter(t => wasTournamentShared(t.code)).map(t => t.code));
        const steps = buildOnboardingSteps({
          teamCount: realTeams,
          tournaments: list ?? [],
          selectedForPending,
          sharedCodes,
        });
        this.steps.set(steps);
        this.currentId.set(currentStepId(steps));
        const show = steps.some(s => !s.done);
        this.visible.set(show);
        this.visibilityChange.emit(show);
      },
      error: () => {
        this.visible.set(false);
        this.visibilityChange.emit(false);
      }
    });
  }

  loadSamples(): void {
    this.loadingSamples.set(true);
    this.teamService.createMultipleTeams(SAMPLE_TEAMS).subscribe({
      next: r => {
        this.loadingSamples.set(false);
        if (r.createdCount) this.alert.successAlert(r.createdCount === 1 ? 'Se creó 1 equipo de ejemplo' : 'Se crearon ' + r.createdCount + ' equipos de ejemplo');
        else this.alert.errorAlert('Los equipos de ejemplo ya estaban cargados.');
        this.refresh();
      },
      error: () => { this.loadingSamples.set(false); this.alert.errorAlert('No se pudieron cargar los equipos de ejemplo.'); }
    });
  }

  hide(): void {
    localStorage.setItem(OnboardingGuideComponent.HIDDEN_KEY, '1');
    this.visible.set(false);
    this.visibilityChange.emit(false);
  }

  isCurrent(step: OnboardingStep): boolean {
    return !step.done && step.id === this.currentId();
  }

  isWait(step: OnboardingStep): boolean {
    return !step.done && step.id !== this.currentId();
  }

  openPrepare(): void {
    if (!this.pendingCode) return;
    setLastTournament(this.pendingCode, this.pendingName);
    this.dashboard.setNameTournament(this.pendingName);
    this.router.navigate(['/admin/tournaments/' + this.pendingCode]);
  }

  share(): void {
    if (!this.shareCode) return;
    shareTournament(this.shareCode, this.alert).then(() => this.refresh());
  }

  private isHidden(): boolean {
    return localStorage.getItem(OnboardingGuideComponent.HIDDEN_KEY) === '1';
  }

  private countSelectedForPending(code: string): number {
    if (!code) return 0;
    const email = typeof sessionStorage === 'undefined' ? '' : sessionStorage.getItem('email');
    const local = typeof localStorage === 'undefined' ? null : localStorage;
    const session = typeof sessionStorage === 'undefined' ? null : sessionStorage;
    return readSetupTeamSelection(local, email, code, session).length;
  }
}
