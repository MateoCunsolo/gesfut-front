import { Component, EventEmitter, Input, Output, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TournamentResponseFull } from '../../../core/models/tournamentResponse';
import { ListMatchDaysComponent } from '../../../admin/match-day/list-match-days/list-match-days.component';
import { ListTeamsTournamentsComponent } from '../../../admin/list-team-tournaments/list-teams-tournaments.component';
import { PrizeDashboardComponent } from '../../../admin/prizes/prize-dashboard/prize-dashboard.component';
import { LastsMatchesComponent } from '../../../admin/lasts-matches/lasts-matches.component';
import { currentDayIndex, dayPercent, dayState, matchProgress } from '../../../core/utils/public-board';
import { publicTournamentCommands } from '../../../core/utils/public-section';
import { roundLabel } from '../../../core/utils/round-label';
import { tournamentPublicLink } from '../../../core/utils/share-tournament';
import { PublicFooterComponent, PublicHeaderComponent } from './public-chrome.component';
import { PublicHomeComponent } from './public-home.component';
import { PublicTableComponent } from './public-table.component';

/**
 * Torneo público en desktop (>= 1024 px): cabecera con marcador y progreso de fechas, pestañas reales (/<código>/<sección>) y el contenido.
 * Nunca entra al cascarón del organizador. Bajo 1024 px la página pública sigue con su plantilla mobile.
 */
@Component({
  selector: 'app-public-desktop',
  standalone: true,
  imports: [RouterLink, PublicHeaderComponent, PublicFooterComponent, PublicHomeComponent, PublicTableComponent, ListMatchDaysComponent, ListTeamsTournamentsComponent, PrizeDashboardComponent, LastsMatchesComponent],
  templateUrl: './public-desktop.component.html',
  styleUrls: ['./public-desktop.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class PublicDesktopComponent {
  @Input({ required: true }) tournament!: TournamentResponseFull;
  @Input() section = 'recap';
  @Input() code = '';
  @Input() loading = false;
  @Input() failed = false;
  @Input() archived = false;
  @Output() retry = new EventEmitter<void>();

  readonly tabs = [
    { id: 'recap', label: 'Inicio' },
    { id: 'list-teams-tournament', label: 'Equipos' },
    { id: 'match-days', label: 'Fixture' },
    { id: 'leaderboard', label: 'Tabla' },
    { id: 'prizes', label: 'Premios' },
  ];
  state = dayState;
  percent = dayPercent;
  label = roundLabel;

  get ready(): boolean { return !this.loading && !this.failed && !!this.tournament?.code; }
  get days() { return this.tournament?.matchDays ?? []; }
  get currentIndex(): number { return currentDayIndex(this.days); }
  get current() { return this.days[this.currentIndex]; }
  get leagueDays(): number { return this.days.filter(day => !day.isPlayOff).length; }
  get progress() { return matchProgress(this.days); }
  get teamsCount(): number { return this.tournament?.participants?.length ?? 0; }
  get link(): string { return tournamentPublicLink(this.code || this.tournament?.code || '').replace(/^https?:\/\//, ''); }
  get title(): string { return this.ready ? this.tournament.name : this.failed ? 'Torneo' : 'Cargando torneo…'; }
  commands(tab: string): string[] { return publicTournamentCommands(this.code, tab); }
  active(tab: string): boolean { return this.section === tab || (tab === 'recap' && this.section === 'lasts-matches'); }
}
