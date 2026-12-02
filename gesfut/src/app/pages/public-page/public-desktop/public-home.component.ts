import { Component, DestroyRef, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { MatchDayResponse, MatchResponse, TournamentResponseFull } from '../../../core/models/tournamentResponse';
import { TopScorerResponse } from '../../../core/models/topScorersResponse';
import { LeaderboardService } from '../../../admin/leaderboard/leaderboard.service';
import { ChampionsComponent } from '../../../shared/champions/champions.component';
import { isByeMatch, restingTeam } from '../../../core/utils/bye';
import { penaltiesLabel } from '../../../core/utils/penalties';
import { roundLabel } from '../../../core/utils/round-label';
import { currentDayIndex, dayCountLabel, dayState, formatKickoff, initialsOf, sortedMatches, standingsUpTo, venueOf } from '../../../core/utils/public-board';
import { PublicStandingsComponent } from './public-standings.component';

/** Torneo público (desktop), Inicio: fecha actual + goleador a la izquierda, tabla a la derecha y las fechas abajo. */
@Component({
  selector: 'app-public-home',
  standalone: true,
  imports: [ChampionsComponent, PublicStandingsComponent],
  templateUrl: './public-home.component.html',
  styleUrls: ['./public-board.scss', './public-home.component.scss']
})
export class PublicHomeComponent implements OnChanges {
  @Input({ required: true }) tournament!: TournamentResponseFull;
  @Output() openFixture = new EventEmitter<void>();

  private readonly destroyRef = inject(DestroyRef);
  private readonly leaderboard = inject(LeaderboardService);
  private statsSub?: Subscription;
  private statsCode = '';
  /** Fecha elegida en la tira de abajo. null = la actual. */
  picked: number | null = null;
  topScorer: TopScorerResponse | null = null;
  scorersLoaded = false;

  label = roundLabel;
  initials = initialsOf;
  venue = venueOf;
  kickoff = formatKickoff;
  penalties = penaltiesLabel;
  countLabel = dayCountLabel;
  state = dayState;
  isBye = isByeMatch;
  resting = restingTeam;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['tournament']) {
      const code = this.tournament?.code ?? '';
      if (code && code !== this.statsCode) {
        this.statsCode = code;
        this.picked = null;
        this.loadScorers(code);
      }
      if (this.picked != null && this.picked >= (this.tournament?.matchDays.length ?? 0)) this.picked = null;
    }
  }

  private loadScorers(code: string): void {
    this.statsSub?.unsubscribe();
    this.scorersLoaded = false;
    this.topScorer = null;
    this.statsSub = this.leaderboard.getTopScorers(code).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: scorers => { this.topScorer = scorers.find(scorer => scorer.goals > 0) ?? null; this.scorersLoaded = true; },
      error: () => { this.scorersLoaded = true; }
    });
  }

  get days(): MatchDayResponse[] { return this.tournament.matchDays; }
  get currentIndex(): number { return currentDayIndex(this.days); }
  get shownIndex(): number { return this.picked ?? this.currentIndex; }
  get shown(): MatchDayResponse | null { return this.days[this.shownIndex] ?? null; }
  get matches(): MatchResponse[] { return sortedMatches(this.shown); }
  get upTo(): number | null { return standingsUpTo(this.days); }
  get mvp(): string { return this.shown?.mvpPlayer?.trim() ?? ''; }

  /** «En curso» solo con partidos ya jugados en una fecha abierta; la cerrada es «Finalizada»; el resto, «Próxima». */
  chipFor(index: number): { text: string; css: string } {
    const day = this.days[index];
    const s = dayState(day);
    if (s === 'complete') return { text: 'Finalizada', css: 'chip-done' };
    if (s === 'curso') return { text: 'En curso', css: 'chip-curso' };
    return { text: index === this.currentIndex ? 'Próxima' : 'Pendiente', css: 'chip-next' };
  }

  pick(index: number): void { this.picked = index === this.currentIndex ? null : index; }
  homeWins(match: MatchResponse): boolean { return match.isFinished && match.homeGoals > match.awayGoals; }
  awayWins(match: MatchResponse): boolean { return match.isFinished && match.awayGoals > match.homeGoals; }
  trackDay(_: number, day: MatchDayResponse): number { return day.idMatchDay; }
}
