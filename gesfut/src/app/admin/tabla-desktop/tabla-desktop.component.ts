import { Component, Input } from '@angular/core';
import { ParticipantResponse, TournamentResponseFull } from '../../core/models/tournamentResponse';
import { TopScorerResponse } from '../../core/models/topScorersResponse';
import { TopYellowCardResponse } from '../../core/models/topYellowCardsResponse';
import { TopRedCardsResponse } from '../../core/models/topRedCardsResponse';
import { TournamentBandComponent } from '../tournament-band/tournament-band.component';
import { bestDefense, esDecimal, FormMark, goalDiffLabel, initialsOf, pluralize, recentForm, tableSummary } from '../../core/utils/tabla-insights';

/**
 * Tanda 3a (desktop ≥ 1024 px, solo organizador): «Tabla» en formato tablero.
 * Usa únicamente lo que ya devuelve el back: la clasificación, el calendario y los rankings de goleadores y tarjetas.
 */
@Component({
  selector: 'app-tabla-desktop',
  standalone: true,
  imports: [TournamentBandComponent],
  templateUrl: './tabla-desktop.component.html',
  styleUrls: ['./tabla-desktop.component.scss', './tabla-desktop.side.scss']
})
export class TablaDesktopComponent {
  @Input({ required: true }) tournament!: TournamentResponseFull;
  @Input() topScorers: TopScorerResponse[] = [];
  @Input() topYellowCards: TopYellowCardResponse[] = [];
  @Input() topRedCards: TopRedCardsResponse[] = [];
  @Input() statsLoaded = false;
  @Input() championOfLeagueId = 0;
  @Input() championOfPlayoffsId = 0;

  readonly initials = initialsOf;
  readonly diff = goalDiffLabel;
  readonly decimal = esDecimal;
  readonly pluralize = pluralize;

  get summary() { return tableSummary(this.tournament); }
  get defense() { return bestDefense(this.tournament.participants); }
  get hasGames(): boolean { return this.tournament.participants.some(team => team.statistics.matchesPlayed > 0); }
  get scorers(): TopScorerResponse[] { return [...this.topScorers].sort((a, b) => b.goals - a.goals).slice(0, 3); }
  get yellows(): TopYellowCardResponse[] { return [...this.topYellowCards].sort((a, b) => b.yellowCards - a.yellowCards).slice(0, 3); }
  get reds(): TopRedCardsResponse[] { return [...this.topRedCards].sort((a, b) => b.redCards - a.redCards).slice(0, 3); }
  get hasCards(): boolean { return this.yellows.length > 0 || this.reds.length > 0; }
  get lastDayLabel(): string { const day = this.summary.upToDay; return day ? 'Hasta la fecha ' + day : ''; }

  form(team: ParticipantResponse): FormMark[] { return recentForm(team.name, this.tournament.matchDays, 5); }
  goalsLabel(goals: number): string { return goals === 1 ? 'gol' : 'goles'; }
  defenseText(): string {
    const d = this.defense;
    if (!d) return '';
    return pluralize(d.goalsAgainst, 'gol en contra', 'goles en contra') + ' en ' + pluralize(d.played, 'partido', 'partidos') + '. Un promedio de ' + esDecimal(d.average, 2) + ' por partido.';
  }
  isChampion(team: ParticipantResponse): boolean {
    return (!!this.championOfLeagueId && team.idParticipant === this.championOfLeagueId) || (!!this.championOfPlayoffsId && team.idParticipant === this.championOfPlayoffsId);
  }
  championLabel(team: ParticipantResponse): string {
    if (this.championOfPlayoffsId && team.idParticipant === this.championOfPlayoffsId) return 'Campeón de playoff';
    return 'Campeón de liga';
  }
}