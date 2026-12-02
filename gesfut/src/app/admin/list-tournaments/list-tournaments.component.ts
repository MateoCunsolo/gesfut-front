import { setLastTournament } from '../../core/utils/last-tournament';
import { archivedTournamentNavigation } from '../../core/utils/public-section';
import { TOURNAMENT_NAME_FORBIDDEN_MESSAGE, tournamentNameHasForbiddenChars } from '../../core/utils/tournament-name';
import { httpErrorMessage } from '../../core/utils/http-error';
import { Component, EventEmitter, HostListener, OnDestroy, Output, inject } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { TournamentResponseShort } from '../../core/models/tournamentResponseShort';
import { Router } from '@angular/router';
import { DashboardService } from '../../core/services/dashboard.service';
import { TournamentService } from '../../core/services/tournament/tournament.service';
import { INITIAL_TOURNAMENT } from '../../core/services/tournament/initial-tournament';
import { AlertService } from '../../core/services/alert.service';
import { AdminService } from '../../core/services/manager/admin.service';
import { TournamentResponseFull } from '../../core/models/tournamentResponse';
import { tournamentChip } from '../dashboard/panel-insights';
import { ListBoardComponent } from '../list-shared/list-board.component';
import { ListLayoutComponent } from '../list-shared/list-layout.component';
import { ListScorebandComponent, ScorebandStat } from '../list-shared/list-scoreband.component';
import { initialsOf, pluralize, tournamentCounts, tournamentRowAria, tournamentRowLine, tournamentRowSegments } from '../list-shared/list-insights';

@Component({
    selector: 'app-list-tournaments',
    imports: [DatePipe, CommonModule, ListLayoutComponent, ListBoardComponent, ListScorebandComponent],
    templateUrl: './list-tournaments.component.html',
    styleUrl: './list-tournaments.component.scss'
})
export class ListTournamentsComponent implements OnDestroy {


  haveTournaments: boolean = false;
  tournaments: TournamentResponseShort[] = [];
  filteredTournaments: TournamentResponseShort[] = [];
  searchQuery: string = '';
  filter: string = 'all';

  /** Tanda 2a: desde 1024 px se usa la lista tipo tablero; por debajo queda la plantilla mobile de siempre. */
  isDesktop = false;
  openMenuCode: string | null = null;
  readonly filterOptions = [
    { id: 'all', label: 'Todos' },
    { id: 'armado', label: 'En armado' },
    { id: 'curso', label: 'En curso' },
    { id: 'finished', label: 'Finalizados' },
    { id: 'trash', label: 'Archivados' }
  ];
  private readonly adminService = inject(AdminService);
  private readonly fulls = new Map<string, TournamentResponseFull>();
  private readonly requested = new Set<string>();
  private mq: MediaQueryList | null = null;
  private readonly onMq = (e: MediaQueryListEvent) => { this.isDesktop = e.matches; this.openMenuCode = null; if (e.matches) this.loadRowDetails(); };

  constructor(private tournamentService: TournamentService, private route: Router, private dashboardService: DashboardService, private alertService: AlertService) { }

  ngOnInit(): void {
    if (typeof window !== 'undefined' && window.matchMedia) {
      this.mq = window.matchMedia('(min-width: 1024px)');
      this.isDesktop = this.mq.matches;
      this.mq.addEventListener('change', this.onMq);
    }
    this.tournamentService.currentListTournaments.subscribe({
      next: (response: TournamentResponseShort[]) => {
        this.tournaments = response;
        this.haveTournaments = this.tournaments.length > 0;
        if (this.haveTournaments) {
          this.applyFilters();
        }
      }
    })

  }

  ngOnDestroy(): void { this.mq?.removeEventListener('change', this.onMq); }

  reOrganizeTournaments() {

  }



  restoreTournament(code: string) {
    this.alertService.confirmAlert('¿Estás seguro de que quieres restaurar este torneo?', 'Se recuperarán todos los datos', 'Sí, restaurar').then((result) => {
      if (result.isConfirmed) {
        this.tournamentService.changeIsActive(code, true).subscribe({
          next: (response) => {
            if (response) {
              this.tournaments.find(tournament => tournament.code === code)!.isActive = true;
              this.tournamentService.getTournamentShortList().subscribe({
                next: (response) => {
                  this.tournaments = response;
                  this.applyFilters();
                }
              });
            }
          }
        });
      } else {
        this.alertService.errorAlert('Operación cancelada');
      }
    })

  }

  /** Revisión crítica #4: amarillas para suspender y fechas por roja, por torneo. */
  async editDiscipline(item: TournamentResponseShort) {
    const yellows = await this.alertService.updateNumberInputAlert(`Amarillas acumuladas que suspenden 1 fecha (actual: ${item.yellowCardsToSuspend ?? 5})`);
    if (yellows === null) return;
    const reds = await this.alertService.updateNumberInputAlert(`Fechas de suspensión por roja (actual: ${item.redCardSuspensionMatches ?? 1})`);
    if (reds === null) return;
    this.tournamentService.updateDiscipline(item.code, yellows, reds).subscribe({
      next: () => {
        item.yellowCardsToSuspend = yellows;
        item.redCardSuspensionMatches = reds;
        this.alertService.successAlert(`Sanciones: ${yellows} amarillas suspenden 1 fecha; una roja suspende ${reds} fecha${reds === 1 ? '' : 's'}. Se recalcularon las suspensiones.`);
      },
      error: (e) => this.alertService.errorAlert(e?.error?.error ?? e?.error?.message ?? 'No se pudieron guardar las reglas.')
    });
  }

  deleteTournament(code: string) {
    this.alertService.confirmAlert('¿Eliminar este torneo?', 'Si todavía no se jugó ningún partido, se borra definitivamente. Si ya hubo partidos, se archiva: sigue visible en su link pero no se puede modificar.', 'Sí, eliminar').then((result) => {
      if (!result.isConfirmed) return;
      this.tournamentService.deleteTournament(code).subscribe({
        next: (response) => {
          this.alertService.successAlert(response.action === 'DELETE' ? 'Torneo eliminado' : 'Torneo archivado: sigue visible en su link');
          this.tournamentService.getTournamentShortList().subscribe({
            next: (list) => {
              this.tournaments = list;
              this.applyFilters();
            }
          });
        },
        error: (e) => this.alertService.errorAlert(e?.error?.error ?? e?.error?.message ?? 'No se pudo eliminar el torneo.')
      });
    });
  }



  changeComponent(component: string) {
    this.dashboardService.setActiveDashboardAdminComponent(component);
  }

  changeNameTournament(code: string) {
    this.alertService.inputAlert('Introduce el nuevo nombre del torneo').then((result) => {
      let name = result.value;
      if (name === null) {
      } else if (name === '') {
        this.alertService.errorAlert('Debes introducir un nombre');
      } else if (name === this.tournaments.find(tournament => tournament.code === code)!.name) {
        this.alertService.errorAlert('El nombre introducido es igual al actual');
      } else if (name.length > 50 || name.length < 3) {
        this.alertService.errorAlert('El nombre debe tener entre 3 y 50 caracteres');
      } else if (tournamentNameHasForbiddenChars(name)) {
        this.alertService.errorAlert(TOURNAMENT_NAME_FORBIDDEN_MESSAGE);
      } else {

        let flag = false;
        this.tournaments.forEach(tournament => {
          if (tournament.name === name) {
            flag = true;
          }
        });
        if (flag) {
          this.alertService.errorAlert('Ya existe un torneo con ese nombre');
        } else {
          // Bug retest (D): se guarda el nombre anterior y, si el servidor rechaza (p. ej. torneo finalizado), se restaura y se muestra el motivo.
          const target = this.tournaments.find(tournament => tournament.code === code)!;
          const previous = target.name;
          target.name = 'Cambiando nombre\u2026';
          this.tournamentService.changeNameTournament(code, name).subscribe({
            next: (response) => {
              target.name = response ? name : previous;
              this.applyFilters();
            },
            error: (err) => {
              target.name = previous;
              this.applyFilters();
              this.alertService.errorAlert(httpErrorMessage(err, 'No se pudo cambiar el nombre.'));
            }
          });
        }
      }
    });

  }

  toTournament(code: string) {
    // Revisión crítica #13: un torneo archivado se ve en su página pública (solo lectura).
    if (this.tournaments.find(tournament => tournament.code === code)!.isActive === false) {
      const nav = archivedTournamentNavigation(code);
      this.route.navigate(nav.commands, nav.extras);
      return;
    }
    this.tournamentService.currentTournament.next(INITIAL_TOURNAMENT);
    setLastTournament(code, this.tournaments.find(tournament => tournament.code === code)?.name || '');
    this.dashboardService.setNameTournament(this.tournaments.find(tournament => tournament.code === code)?.name || '');
    this.route.navigate([`/admin/tournaments/${code}`]);
  }


  applyFilters(): void {
    this.filteredTournaments = this.tournaments.filter(tournament => {
      const matchesSearch = tournament.name.toLowerCase().includes(this.searchQuery.toLowerCase());
      const matchesFilter =
        (this.filter === 'all' && tournament.isActive) ||
        (this.filter === 'finished' && tournament.isFinished && tournament.isActive) ||
        (this.filter === 'inProgress' && !tournament.isFinished && tournament.isActive) || 
        (this.filter === 'armado' && !tournament.isFinished && tournament.isActive && !tournament.haveParticipants) ||
        (this.filter === 'curso' && !tournament.isFinished && tournament.isActive && tournament.haveParticipants) ||
        (this.filter === 'trash' && tournament.isActive === false);
      return matchesSearch && matchesFilter;
    });
    
    this.haveTournaments = this.filteredTournaments.length > 0;
    this.loadRowDetails();
  }
  

  onSearchChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const query = input.value || '';
    this.searchQuery = query;
    this.applyFilters();
  }

  onFilterChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const filter = select.value || 'all';
    this.filter = filter;
    this.applyFilters();
  }

  /** Desktop: filtro por botones. */
  setFilter(id: string): void {
    this.filter = id;
    this.openMenuCode = null;
    this.applyFilters();
  }

  /** Desktop: LIMPIAR borra solo el texto del buscador (y solo se ve cuando hay texto). */
  clearSearch(): void {
    this.searchQuery = '';
    this.applyFilters();
  }

  get counts() { return tournamentCounts(this.tournaments); }
  get scoreTitle(): string { return pluralize(this.counts.active, 'torneo', 'torneos'); }
  get scoreMeta(): string { return this.counts.active ? 'Elegí uno para seguirlo o terminar de armarlo.' : 'Creá tu primer torneo para empezar.'; }
  get scoreStats(): ScorebandStat[] {
    const c = this.counts;
    return [
      { value: String(c.armado), label: 'En armado', tone: 'amber' },
      { value: String(c.curso), label: 'En curso', tone: 'green' },
      { value: String(c.final), label: 'Finalizado', tone: '' }
    ];
  }

  count(n: number): string { return pluralize(n, 'torneo', 'torneos'); }
  initials(t: TournamentResponseShort): string { return initialsOf(t.name); }
  chipOf(t: TournamentResponseShort) { return tournamentChip(t); }
  lineOf(t: TournamentResponseShort): string { return tournamentRowLine(t, this.fulls.get(t.code)); }
  segmentsOf(t: TournamentResponseShort) { return tournamentRowSegments(t, this.fulls.get(t.code)); }
  barLabel(t: TournamentResponseShort): string { return tournamentRowAria(t, this.fulls.get(t.code)); }

  toggleMenu(code: string, event: Event): void {
    event.stopPropagation();
    this.openMenuCode = this.openMenuCode === code ? null : code;
  }

  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  closeMenu(): void { this.openMenuCode = null; }

  /** Desktop: fecha actual, equipos y campeón salen del torneo completo (endpoint que ya usa el panel). Solo con calendario. */
  private loadRowDetails(): void {
    if (!this.isDesktop) return;
    const codes = this.tournaments
      .filter(t => t.isActive !== false && t.haveParticipants && !this.requested.has(t.code))
      .map(t => t.code)
      .slice(0, 30);
    for (const code of codes) {
      this.requested.add(code);
      this.adminService.getTournament(code).subscribe({
        next: (full) => { if (full) this.fulls.set(code, full); },
        error: () => { /* sin detalle: la fila queda con el texto genérico del estado */ }
      });
    }
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.filter = 'all';
    this.applyFilters();
  }



}  
