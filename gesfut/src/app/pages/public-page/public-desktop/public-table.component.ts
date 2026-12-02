import { Component, DestroyRef, Input, OnChanges, SimpleChanges, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, Subscription } from 'rxjs';
import { TournamentResponseFull } from '../../../core/models/tournamentResponse';
import { TopScorerResponse } from '../../../core/models/topScorersResponse';
import { TopYellowCardResponse } from '../../../core/models/topYellowCardsResponse';
import { TopRedCardsResponse } from '../../../core/models/topRedCardsResponse';
import { LeaderboardService } from '../../../admin/leaderboard/leaderboard.service';
import { standingsUpTo } from '../../../core/utils/public-board';
import { PublicStandingsComponent } from './public-standings.component';

interface RankItem { name: string; team: string; count: number; }

/** Torneo público (desktop), Tabla: posiciones completas y los rankings de goleadores, amarillas y rojas (mismos datos que mobile). */
@Component({
  selector: 'app-public-table',
  standalone: true,
  imports: [PublicStandingsComponent],
  template: `
    <div class="table-grid">
      <section class="col" aria-labelledby="table-title">
        <div class="sec-head"><h2 class="sec-title" id="table-title">Clasificación</h2></div>
        <app-public-standings [participants]="tournament.participants" [upTo]="upTo" [championOfLeagueId]="tournament.championOfLeagueId" [championOfPlayoffsId]="tournament.championOfPlayoffsId" />
      </section>
      <aside class="col" aria-label="Rankings del torneo">
        <div class="sec-head"><h2 class="sec-title">Rankings</h2></div>
        <article class="board"><div class="board-bar"><span>Goleadores</span></div>
          <ol class="rank">@for (item of scorers; track $index; let i = $index) { <li [class.first]="i === 0"><span class="n">{{ i + 1 }}</span><span class="who"><b>{{ item.name }}</b><small>{{ item.team }}</small></span><strong class="goals">{{ item.count }}</strong></li> } @empty { <li class="none">{{ loaded ? 'Todavía no hay goles registrados.' : 'Cargando goleadores…' }}</li> }</ol></article>
        <article class="board"><div class="board-bar"><span>Amarillas</span></div>
          <ol class="rank">@for (item of yellow; track $index; let i = $index) { <li><span class="n">{{ i + 1 }}</span><span class="who"><b>{{ item.name }}</b><small>{{ item.team }}</small></span><strong class="count">{{ item.count }}</strong></li> } @empty { <li class="none">{{ loaded ? 'Todavía no hay amarillas registradas.' : 'Cargando amarillas…' }}</li> }</ol></article>
        <article class="board"><div class="board-bar"><span>Rojas</span></div>
          <ol class="rank">@for (item of red; track $index; let i = $index) { <li><span class="n">{{ i + 1 }}</span><span class="who"><b>{{ item.name }}</b><small>{{ item.team }}</small></span><strong class="count">{{ item.count }}</strong></li> } @empty { <li class="none">{{ loaded ? 'Todavía no hay rojas registradas.' : 'Cargando rojas…' }}</li> }</ol></article>
      </aside>
    </div>
  `,
  styleUrls: ['./public-board.scss', './public-table.component.scss']
})
export class PublicTableComponent implements OnChanges {
  @Input({ required: true }) tournament!: TournamentResponseFull;
  private readonly destroyRef = inject(DestroyRef);
  private readonly leaderboard = inject(LeaderboardService);
  private sub?: Subscription;
  private statsCode = '';
  scorers: RankItem[] = [];
  yellow: RankItem[] = [];
  red: RankItem[] = [];
  loaded = false;

  get upTo(): number | null { return standingsUpTo(this.tournament.matchDays); }

  ngOnChanges(changes: SimpleChanges): void {
    const code = this.tournament?.code ?? '';
    if (changes['tournament'] && code && code !== this.statsCode) { this.statsCode = code; this.load(code); }
  }

  private load(code: string): void {
    this.sub?.unsubscribe();
    this.loaded = false;
    this.sub = forkJoin({ scorers: this.leaderboard.getTopScorers(code), yellow: this.leaderboard.getYellowCard(code), red: this.leaderboard.getTopRedCards(code) })
      .pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: ({ scorers, yellow, red }) => {
          this.scorers = scorers.filter((s: TopScorerResponse) => s.goals > 0).slice(0, 10).map(s => ({ name: s.playerName, team: s.teamName, count: s.goals }));
          this.yellow = yellow.filter((s: TopYellowCardResponse) => s.yellowCards > 0).slice(0, 5).map(s => ({ name: s.playerName, team: s.teamName, count: s.yellowCards }));
          this.red = red.filter((s: TopRedCardsResponse) => s.redCards > 0).slice(0, 5).map(s => ({ name: s.playerName, team: s.teamName, count: s.redCards }));
          this.loaded = true;
        },
        error: () => { this.loaded = true; }
      });
  }
}
