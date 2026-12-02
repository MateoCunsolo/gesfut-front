import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TournamentResponseFull } from '../../core/models/tournamentResponse';
import { INITIAL_TOURNAMENT } from '../../core/services/tournament/initial-tournament';
import { TournamentService } from '../../core/services/tournament/tournament.service';
import { CommonModule } from '@angular/common';
import { LeaderboardService } from './leaderboard.service';
import { TopScorerResponse } from '../../core/models/topScorersResponse';
import { TopYellowCardResponse } from '../../core/models/topYellowCardsResponse';
import { TopRedCardsResponse } from '../../core/models/topRedCardsResponse';
import { forkJoin, Subscription } from 'rxjs';
import { AlertService } from '../../core/services/alert.service';
import { adminDesktopSignal } from '../../core/utils/admin-desktop';
import { TablaDesktopComponent } from '../tabla-desktop/tabla-desktop.component';

@Component({
  selector: 'app-leaderboard',
  imports: [CommonModule, TablaDesktopComponent],
  templateUrl: './leaderboard.component.html',
  styleUrl: './leaderboard.component.scss'
})
export class LeaderboardComponent {
  tournament: TournamentResponseFull = INITIAL_TOURNAMENT;
  topScorers: TopScorerResponse[] = [];
  topYellowCards: TopYellowCardResponse[] = [];
  topRedCards: TopRedCardsResponse[] = [];
  statsLoaded = false;
  expandedTeam = 0;
  idChampionOfPlayoffs: number = 0;
  idChampionOfTournament: number = 0;
  code: string = '';
  /** Tanda 3a: tablero de escritorio (organizador, >= 1024 px). Debajo queda la vista mobile de siempre. */
  readonly desktop = adminDesktopSignal();
  private readonly destroyRef = inject(DestroyRef);
  private statsSubscription?: Subscription;

  constructor(private alertService: AlertService, private tournamentService: TournamentService, private leaderboardService: LeaderboardService) { }

  ngOnInit(): void {
    // Usa el torneo ya cargado (y cacheado) por la página: no vuelve a pedirlo al servidor.
    // Se mantiene suscripto para reflejar cambios tras guardar resultados o generar playoffs.
    this.tournamentService.currentTournament.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response) => {
        this.code = response.code;
        this.tournament = structuredClone(response);
        this.noContainerMatchDayPlayoffs();
        if (this.code) this.loadStatistics();
      }
    });
  }

  loadStatistics() {
    const code = this.tournament.code;
    this.statsSubscription?.unsubscribe();
    this.statsLoaded = false;
    this.statsSubscription = forkJoin({
      scorers: this.leaderboardService.getTopScorers(code),
      yellow: this.leaderboardService.getYellowCard(code),
      red: this.leaderboardService.getTopRedCards(code)
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ scorers, yellow, red }) => {
        this.topScorers = scorers.filter((topScorer: TopScorerResponse) => topScorer.goals > 0);
        this.topYellowCards = yellow.filter((topYellow: TopYellowCardResponse) => topYellow.yellowCards > 0);
        this.topRedCards = red.filter((topRed: TopRedCardsResponse) => topRed.redCards > 0);
        this.statsLoaded = true;
      },
      error: () => { this.statsLoaded = true; }
    });
  }


  findTeam(teamName: string) {
    return this.tournament.participants.find((team) => team.name === teamName)?.idParticipant || 0;
  }

  noContainerMatchDayPlayoffs() {
    // El backend devuelve clasificación de liga y campeones oficiales por etapa.
    this.idChampionOfTournament = this.tournament.championOfLeagueId ?? 0;
    this.idChampionOfPlayoffs = this.tournament.championOfPlayoffsId ?? 0;
  }

  showTeamDetails(idTeam: number) {
    if (idTeam == this.idChampionOfPlayoffs) {
      this.alertService.infoAlert('CAMPEÓN DE PLAYOFF', '' + this.tournament.participants.find((team) => team.idParticipant == this.idChampionOfPlayoffs)?.name);
    } else if (idTeam == this.idChampionOfTournament) {
      this.alertService.infoAlert('CAMPEÓN DE LIGA', '' + this.tournament.participants.find((team) => team.idParticipant == this.idChampionOfTournament)?.name);
    }
  }

}
