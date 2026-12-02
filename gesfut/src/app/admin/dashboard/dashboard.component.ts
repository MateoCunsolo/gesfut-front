import {ChangeDetectionStrategy, Component, computed, inject, signal} from '@angular/core';
import { getLastTournament, forgetLastTournament } from '../../core/utils/last-tournament';
import { DashboardService } from '../../core/services/dashboard.service';
import { Router } from '@angular/router';
import { TournamentService } from '../../core/services/tournament/tournament.service';
import { AdminService } from '../../core/services/manager/admin.service';
import { OnboardingGuideComponent } from '../onboarding-guide/onboarding-guide.component';
import { OwnedNameGate } from '../../core/utils/owned-name';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { MatchResponse, ParticipantResponse } from '../../core/models/tournamentResponse';
import { TournamentResponseShort } from '../../core/models/tournamentResponseShort';
import { countRealTeams } from '../onboarding-guide/onboarding-steps';
import { equiposCardLine, featuredTournament, hasNonByeMatches, nextMatchMeta, nextOpenMatch, standingsFromFull, tournamentChip, tournamentsCardLine } from './panel-insights';

@Component({
    selector: 'app-dashboard',
    imports: [OnboardingGuideComponent],
    templateUrl: './dashboard.component.html',
    styleUrls: ['./dashboard.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent {

  private dashboardService = inject(DashboardService);
  private tournamentService = inject(TournamentService);
  private adminService = inject(AdminService);
  private router = inject(Router);
  lastTournamentClicked: string = '';
  readonly lastTournamentName = signal('');
  /** C(a): oculto hasta que el servidor confirme que el torneo es del usuario. Signal: el componente es OnPush
   *  (con un boolean comun la respuesta asincronica no repintaba y el panel no aparecia nunca). */
  flagIsMyTournament = signal(false);
  readonly guideKnown = signal(false);
  readonly guideVisible = signal(false);
  readonly teamCount = signal(0);
  readonly tournaments = signal<TournamentResponseShort[]>([]);
  readonly featured = signal<TournamentResponseShort | null>(null);
  readonly nextMatch = signal<MatchResponse | null>(null);
  readonly allMatchesFinished = signal(false);
  readonly standings = signal<ParticipantResponse[]>([]);
  readonly tournamentsLine = computed(() => tournamentsCardLine(this.featured(), this.tournaments().length));
  readonly equiposLine = computed(() => equiposCardLine(this.teamCount()));

  constructor() {}

  ngOnInit() {
    const last = getLastTournament();
    this.lastTournamentClicked = last?.code ?? '';
    if (this.lastTournamentClicked !== '') this.isMyTournament(this.lastTournamentClicked);
    this.loadPanel();
  }

  changeComponent(component:string) {
    this.dashboardService.setActiveDashboardAdminComponent(component);
  }

  onGuideVisibility(visible: boolean) {
    this.guideVisible.set(visible);
    this.guideKnown.set(true);
  }

  chipOf(t: TournamentResponseShort) {
    return tournamentChip(t);
  }

  matchMeta(match: MatchResponse): string {
    return nextMatchMeta(match);
  }

  isMyTournament(code: string) {
    // Lote 24/10 (d): el nombre se pide EN PARALELO con la verificacion de propiedad (antes era encadenado);
    // solo se muestra cuando el servidor confirma que el torneo es del usuario.
    // Review 24/10 (privacidad): el nombre solo se publica cuando la propiedad esta confirmada.
    const gate = new OwnedNameGate((n) => this.lastTournamentName.set(n));
    this.tournamentService.getTournamentShort(code).subscribe({ next: (t) => gate.name(t?.name), error: () => {} });
    this.tournamentService.isMyTournament(code).subscribe({
      next: (response) => {
        gate.ownership(!!response);
        if (response) {
          this.flagIsMyTournament.set(true);
        }else{
          this.forgetLastTournament();
        }
      },
      // Error de red/servidor: no se muestra, pero tampoco se borra (se reintenta la proxima vez).
      error: () => { gate.ownership(false); this.flagIsMyTournament.set(false); }
    });
  }

  private forgetLastTournament(): void {
    this.flagIsMyTournament.set(false);
    forgetLastTournament();
  }

  toTournament(code: string) {
    this.tournamentService.tournamentExists(code).subscribe({
      next: (response) => {
        if (response) {
          this.router.navigate([`/admin/tournaments/${code}`]);
          this.dashboardService.setNameTournament(this.lastTournamentName());
      }},
      error: () => {
        this.flagIsMyTournament.set(false);
      }
    });
  }

  toFeaturedOrLast() {
    const t = this.featured();
    const code = t?.code || this.lastTournamentClicked;
    if (!code) {
      this.changeComponent('list-tournaments');
      return;
    }
    if (t?.name) this.dashboardService.setNameTournament(t.name);
    this.router.navigate([`/admin/tournaments/${code}`]);
  }

  private loadPanel(): void {
    forkJoin({
      teams: this.adminService.getTeams().pipe(catchError(() => of([]))),
      list: this.tournamentService.getTournamentShortList().pipe(catchError(() => of([]))),
    }).subscribe(({ teams, list }) => {
      this.teamCount.set(countRealTeams(teams));
      const tournaments = list ?? [];
      this.tournaments.set(tournaments);
      const featured = featuredTournament(tournaments, this.lastTournamentClicked);
      this.featured.set(featured);
      if (featured?.haveParticipants) this.loadInsights(featured.code);
      else {
        this.nextMatch.set(null);
        this.allMatchesFinished.set(false);
        this.standings.set([]);
      }
    });
  }

  private loadInsights(code: string): void {
    this.tournamentService.getTournamentFull(code).subscribe({
      next: (full) => {
        if (!full) {
          this.nextMatch.set(null);
          this.allMatchesFinished.set(false);
          this.standings.set([]);
          return;
        }
        const next = nextOpenMatch(full);
        this.nextMatch.set(next);
        this.allMatchesFinished.set(!next && hasNonByeMatches(full));
        this.standings.set(standingsFromFull(full));
      },
      error: () => {
        this.nextMatch.set(null);
        this.allMatchesFinished.set(false);
        this.standings.set([]);
      }
    });
  }

}
