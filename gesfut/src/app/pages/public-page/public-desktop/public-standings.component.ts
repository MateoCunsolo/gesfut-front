import { Component, Input } from '@angular/core';
import { ParticipantResponse } from '../../../core/models/tournamentResponse';
import { StandingRow, formatDiff, standingRows } from '../../../core/utils/public-board';

/** Torneo público (desktop): tabla de posiciones completa (Pos, Equipo, PJ, G, E, P, GF, GC, DG, Pts). Sin racha ni columnas sticky. */
@Component({
  selector: 'app-public-standings',
  standalone: true,
  template: `
    <article class="board">
      <div class="board-bar"><span>Posiciones</span>@if (upTo) { <span class="bar-sub">Hasta la fecha {{ upTo }}</span> }</div>
      <table class="standings">
        <caption class="sr-only">Clasificación de los equipos del torneo</caption>
        <colgroup><col class="c-pos"><col><col class="c-n"><col class="c-n"><col class="c-n"><col class="c-n"><col class="c-n2"><col class="c-n2"><col class="c-dg"><col class="c-pts"></colgroup>
        <thead><tr>
          <th scope="col" class="position">Pos</th><th scope="col" class="l">Equipo</th>
          <th scope="col"><abbr title="Partidos jugados">PJ</abbr></th><th scope="col"><abbr title="Ganados">G</abbr></th><th scope="col"><abbr title="Empatados">E</abbr></th><th scope="col"><abbr title="Perdidos">P</abbr></th>
          <th scope="col"><abbr title="Goles a favor">GF</abbr></th><th scope="col"><abbr title="Goles en contra">GC</abbr></th><th scope="col"><abbr title="Diferencia de gol">DG</abbr></th><th scope="col" class="points">Pts</th>
        </tr></thead>
        <tbody>
          @for (row of rows; track row.id) {
            <tr [class.lead]="row.position === 1">
              <td class="position">{{ row.position }}</td>
              <td class="team l"><span class="team-name" [attr.title]="row.name">{{ row.name }}</span>@if (championLabel(row); as label) { <i class="fa-solid fa-trophy champ" aria-hidden="true"></i><span class="sr-only"> {{ label }}</span> }</td>
              <td>{{ row.played }}</td><td>{{ row.wins }}</td><td>{{ row.draws }}</td><td>{{ row.losses }}</td>
              <td>{{ row.goalsFor }}</td><td>{{ row.goalsAgainst }}</td><td>{{ diff(row.diff) }}</td><td class="points">{{ row.points }}</td>
            </tr>
          } @empty {
            <tr><td colspan="10" class="table-empty">La clasificación estará disponible cuando se agreguen los equipos.</td></tr>
          }
        </tbody>
      </table>
      <div class="tbl-foot"><span><span class="rk g">G</span>Ganado</span><span><span class="rk e">E</span>Empatado</span><span><span class="rk p">P</span>Perdido</span><span class="rule">3 puntos por partido ganado · 1 por empate</span></div>
    </article>
  `,
  styleUrls: ['./public-board.scss', './public-standings.component.scss']
})
export class PublicStandingsComponent {
  @Input() set participants(value: ParticipantResponse[] | null | undefined) { this.rows = standingRows(value); }
  @Input() upTo: number | null = null;
  @Input() championOfLeagueId: number | null | undefined = null;
  @Input() championOfPlayoffsId: number | null | undefined = null;
  rows: StandingRow[] = [];
  diff = formatDiff;

  championLabel(row: StandingRow): string {
    if (row.id === this.championOfPlayoffsId) return 'Campeón de playoff';
    if (row.id === this.championOfLeagueId) return 'Campeón de liga';
    return '';
  }
}
