import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { MatchDayResponse, MatchResponse, TournamentResponseFull } from '../../core/models/tournamentResponse';
import { TopScorerResponse } from '../../core/models/topScorersResponse';
import { AlertService } from '../../core/services/alert.service';
import { SessionService } from '../../core/services/manager/session.service';
import { INITIAL_TOURNAMENT } from '../../core/services/tournament/initial-tournament';
import { MatchDaysService } from '../../core/services/tournament/match-days.service';
import { TournamentService } from '../../core/services/tournament/tournament.service';
import { isByeMatch } from '../../core/utils/bye';
import { roundLabel } from '../../core/utils/round-label';
import { currentDayIndex, dayState, formatKickoff, goalDiffLabel, initialsOf, pendingLabel, recentForm, rowMode, sortedMatches, venueOf } from '../../core/utils/tournament-board';
import { MatchRowComponent } from '../../shared/match-row/match-row.component';
import { TournamentScorebandComponent } from '../../shared/tournament-scoreband/tournament-scoreband.component';
import { LeaderboardService } from '../leaderboard/leaderboard.service';
import { TimepickerDatepickerIntegrationExample } from '../match-day/list-match-days/timePicker/timePicker.component';

/** D5 (desktop «Tablero»): Inicio del torneo del organizador. Solo se monta desde 1024 px; mobile usa el recap de siempre. */
@Component({
  selector: 'app-tournament-home',
  standalone: true,
  imports: [TournamentScorebandComponent, MatchRowComponent, TimepickerDatepickerIntegrationExample],
  templateUrl: './tournament-home.component.html',
  styleUrls: ['./tournament-home.component.scss', './tournament-home.board.scss']
})
export class TournamentHomeComponent {
  private readonly destroyRef = inject(DestroyRef);
  private readonly tournamentService = inject(TournamentService);
  private readonly matchDaysService = inject(MatchDaysService);
  private readonly leaderboardService = inject(LeaderboardService);
  private readonly session = inject(SessionService);
  private readonly alerts = inject(AlertService);
  private scorerSub?: Subscription;

  tournament: TournamentResponseFull = INITIAL_TOURNAMENT;
  topScorer: TopScorerResponse | null = null;
  scorersLoaded = false;
  showPicker = false;

  constructor() {
    this.tournamentService.currentTournament.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(tournament => {
      this.tournament = tournament;
      if (tournament.code) this.loadScorer(tournament.code);
    });
  }

  private loadScorer(code: string): void {
    this.scorerSub?.unsubscribe();
    this.scorerSub = this.leaderboardService.getTopScorers(code).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (list: TopScorerResponse[]) => {
        this.topScorer = [...(list ?? [])].filter(s => s.goals > 0).sort((a, b) => b.goals - a.goals)[0] ?? null;
        this.scorersLoaded = true;
      },
      error: () => { this.topScorer = null; this.scorersLoaded = true; }
    });
  }

  label = roundLabel;
  initials = initialsOf;
  diff = goalDiffLabel;
  isAuth(): boolean { return this.session.isAuth(); }

  get days(): MatchDayResponse[] { return this.tournament.matchDays; }
  get dayIndex(): number { return currentDayIndex(this.days); }
  get day(): MatchDayResponse | undefined { return this.days[this.dayIndex]; }
  get matches(): MatchResponse[] { return sortedMatches(this.day); }
  get isLastDay(): boolean { return this.dayIndex === this.days.length - 1; }
  get chip(): { text: string; kind: 'complete' | 'curso' | 'pending' } {
    const state = this.day ? dayState(this.day) : 'pending';
    return { text: state === 'complete' ? 'Completa' : state === 'curso' ? 'En curso' : 'Próxima', kind: state };
  }
  get subtitle(): string {
    return [this.isLastDay && !this.day?.isPlayOff ? 'Última fecha' : '', this.day ? pendingLabel(this.day) : ''].filter(Boolean).join(' · ');
  }
  get canSchedule(): boolean { return this.isAuth() && !!this.day && !this.day.isFinished; }
  mode(match: MatchResponse) { return rowMode(this.day!, match, this.tournament.isFinished, this.isAuth()); }

  /** Racha solo si ya hay partidos jugados; el líder se resalta únicamente con partidos jugados. */
  get leaderPlayed(): boolean { return (this.tournament.participants[0]?.statistics.matchesPlayed ?? 0) > 0; }
  form(name: string) { return recentForm(name, this.days); }

  get nextMatch(): MatchResponse | undefined { return this.matches.find(match => !match.isFinished && !isByeMatch(match)); }
  get nextTitle(): string {
    const day = this.day;
    if (!day) return '';
    if (this.tournament.isFinished) return 'Torneo finalizado';
    if (!this.nextMatch) return this.isLastDay ? 'Última fecha completa' : this.label(day) + ' completa';
    if (dayState(day) === 'curso') return this.isLastDay && !day.isPlayOff ? 'Última fecha en juego' : this.label(day) + ' en juego';
    return 'Próxima: ' + this.label(day);
  }
  get nextHint(): string {
    const day = this.day;
    const next = this.nextMatch;
    if (!day) return '';
    if (!next) return day.isFinished ? (this.isLastDay ? 'No hay más fechas programadas.' : '') : 'Ya se jugaron todos los partidos: cerrá la fecha desde Fixture.';
    const when = [formatKickoff(next.dateTime)?.label ?? 'Horario por confirmar', venueOf(next.description)].filter(Boolean).join(' · ');
    const pending = this.matches.filter(match => !match.isFinished && !isByeMatch(match)).length;
    return when + '.' + (pending === 1 ? ' Con ese partido se completa la fecha.' : '');
  }

  onResult(match: MatchResponse): void {
    if (!this.day) return;
    if (match.isFinished) {
      this.matchDaysService.setEditResult(true);
      this.matchDaysService.setActiveMatch(match.id);
      return;
    }
    if (this.matchDaysService.previusMatchDayIsFinished(this.day)) this.matchDaysService.setActiveMatch(match.id);
    else this.alerts.errorAlert('Primero debes finalizar la fecha anterior');
  }

  scheduleAll(): void {
    if (this.tournament.isFinished) { this.alerts.infoAlertTop('El torneo ya ha finalizado.'); return; }
    this.showPicker = true;
  }
  cancelPicker(): void { this.showPicker = false; }
  /** El picker ya guardó los horarios en el servidor: se vuelve a pedir la fecha para mostrar el estado real. */
  reloadAfterSchedule(): void {
    if (this.tournament.code) this.tournamentService.getTournamentFull(this.tournament.code, true).pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }
}