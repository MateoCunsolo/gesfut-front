import { matchesSearch, reconcileSelection } from '../../core/utils/team-selection';
import { naturalCompare } from '../../core/utils/natural-sort';
import { Component, HostListener, inject, OnDestroy, OnInit } from '@angular/core';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AdminService } from '../../core/services/manager/admin.service';
import { TeamResponse } from '../../core/models/teamResponse';
import { NamesTournamentsComponent } from './components/names-tournaments/names-tournaments.component';
import { PlayersComponent } from './components/players/players.component';
import { DashboardService } from '../../core/services/dashboard.service';
import { NgClass } from '@angular/common';
import { AddPlayerComponent } from "./components/players/add-player/add-player.component";
import { FormsModule } from '@angular/forms';
import { TeamService } from '../../core/services/tournament/team.service';
import { TeamRemovalService } from '../../core/services/tournament/team-removal.service';
import { TournamentService } from '../../core/services/tournament/tournament.service';
import { ParticipantShortResponse } from '../../core/models/participantShortResponse';
import { ListBoardComponent } from '../list-shared/list-board.component';
import { ListLayoutComponent } from '../list-shared/list-layout.component';
import { ListScorebandComponent, ScorebandStat } from '../list-shared/list-scoreband.component';
import { distinctTournaments, initialsOf, pluralize, teamTournamentsLine } from '../list-shared/list-insights';

@Component({
    selector: 'app-names-teams',
    imports: [NamesTournamentsComponent, PlayersComponent, NgClass, FormsModule, ListLayoutComponent, ListBoardComponent, ListScorebandComponent],
    templateUrl: './names-teams.component.html',
    styleUrl: './names-teams.component.scss'
})
export class NamesTeamsComponent implements OnInit, OnDestroy {
  public selectedParticipantId: number | null = null;
  protected idSelected: number = 0;
  protected nameClicked: string = '';
  protected nameTouranemt: string = '';
  private adminService = inject(AdminService);
  private dashBoardService = inject(DashboardService);
  protected teamsGlobales: TeamResponse[] = [];
  protected teamsGlobalesInputFilter: TeamResponse[] = []
  protected inputText: string = '';
  protected indexSelectedBefore: number = 0;
  protected indexSelectedAfter: number = 0;
  protected thereAreNotTeams: boolean = false;
  protected isGlobalTeams: boolean = false;
  protected codeTouranment: string = '';
  protected colorSelected: string = '';
  bindingSelect : number = 0;
  clickedToOcultPlayers: boolean = false;
  /** Tanda 2a: desde 1024 px lista tipo tablero y detalle del equipo aparte; por debajo queda la plantilla mobile de siempre. */
  isDesktop = false;
  detailOpen = false;
  openMenuId: number | null = null;
  participations: Record<number, ParticipantShortResponse[]> = {};
  participationsReady = false;
  tournamentNames: Record<string, string> = {};
  private participationsRequested = false;
  private teamService = inject(TeamService);
  private teamRemoval = inject(TeamRemovalService);
  private tournamentService = inject(TournamentService);
  private mq: MediaQueryList | null = null;
  private readonly onMq = (e: MediaQueryListEvent) => { this.isDesktop = e.matches; this.openMenuId = null; if (e.matches) this.loadParticipations(); };
  constructor() {}

  ngOnInit() {
    if (typeof window !== 'undefined' && window.matchMedia) {
      this.mq = window.matchMedia('(min-width: 1024px)');
      this.isDesktop = this.mq.matches;
      this.mq.addEventListener('change', this.onMq);
    }
    this.tournamentService.currentListTournaments.subscribe((list) => {
      const names: Record<string, string> = {};
      for (const t of list ?? []) names[t.code] = t.name;
      this.tournamentNames = names;
    });
    this.loadTeams();
  }

  ngOnDestroy() { this.mq?.removeEventListener('change', this.onMq); }

  /** Plan 22/10 #2: tras borrar/deshabilitar/habilitar se recarga la lista. */
  onTeamChanged(event: { id: number; action: 'DELETE' | 'DISABLE' | 'ENABLE' }) {
    if (event.action === 'DELETE') { this.idSelected = 0; this.clickedToOcultPlayers = false; this.detailOpen = false; this.participationsRequested = false; this.participationsReady = false; this.loadTeams(); return; }
    const team = this.teamsGlobales.find(t => t.id === event.id);
    if (team) team.status = event.action === 'ENABLE';
  }

  private loadTeams() {
    this.adminService.getTeams().subscribe((response) => {
      // Plan 22/10 #12: orden natural (Equipo 2 antes que Equipo 10).
      response = [...response].sort((a, b) => naturalCompare(a.name, b.name));
      this.teamsGlobales = response;
      this.teamsGlobalesInputFilter = response;
      this.thereAreNotTeams = false;
      if (this.teamsGlobales.length > 0) {
        this.indexSelectedAfter = 0;
        this.idSelected = this.teamsGlobales[0].id;
        this.bindingSelect = this.idSelected;
        this.nameClicked = this.teamsGlobales[0].name;
        this.colorSelected = this.teamsGlobales[0].color;
      }else{
        this.thereAreNotTeams = true;
      }
      this.loadParticipations();
    });
  }

  /** Desktop: torneos de cada equipo, con el servicio que ya usa el detalle (una consulta por equipo, en paralelo). */
  private loadParticipations() {
    if (!this.isDesktop || this.participationsRequested || !this.teamsGlobales.length) return;
    this.participationsRequested = true;
    const teams = this.teamsGlobales;
    forkJoin(teams.map(t => this.teamService.getParticipantsShortAllTournamemts(t.id).pipe(catchError(() => of([] as ParticipantShortResponse[]))))).subscribe((all) => {
      const map: Record<number, ParticipantShortResponse[]> = {};
      teams.forEach((t, i) => { map[t.id] = all[i] ?? []; });
      this.participations = map;
      this.participationsReady = true;
    });
  }

  get scoreTitle(): string { return pluralize(this.teamsGlobales.length, 'equipo', 'equipos'); }
  get scoreStats(): ScorebandStat[] {
    const players = this.teamsGlobales.reduce((n, t) => n + this.playersOf(t), 0);
    return [
      { value: String(this.teamsGlobales.length), label: 'Equipos', tone: '' },
      { value: this.participationsReady ? String(distinctTournaments(this.participations)) : '–', label: 'Torneos', tone: 'amber' },
      { value: String(players), label: 'Jugadores', tone: 'green' }
    ];
  }
  count(n: number): string { return pluralize(n, 'equipo', 'equipos'); }
  initials(t: TeamResponse): string { return initialsOf(t.name); }
  playersOf(t: TeamResponse): number { return (t.players ?? []).filter(p => p.status !== false).length; }
  tournamentsOf(t: TeamResponse): string { return this.participationsReady ? String((this.participations[t.id] ?? []).length) : '–'; }
  lineOf(t: TeamResponse): string { return this.participationsReady ? teamTournamentsLine(this.participations[t.id], this.tournamentNames) : 'Cargando torneos…'; }

  /** Desktop: abrir un equipo muestra su detalle (torneos, jugadores y acciones de siempre). */
  openTeam(id: number) {
    this.openMenuId = null;
    this.clickedToOcultPlayers = false;
    this.selectedParticipantId = null;
    this.showParticipants(id);
    this.detailOpen = true;
  }

  closeDetail() { this.detailOpen = false; this.openMenuId = null; }

  toggleMenu(id: number, event: Event) {
    event.stopPropagation();
    this.openMenuId = this.openMenuId === id ? null : id;
  }

  @HostListener('document:click')
  @HostListener('document:keydown.escape')
  closeMenu() { this.openMenuId = null; }

  /** Mismo flujo que el botón del detalle: borra si nunca jugó, si no lo deshabilita (el diálogo lo explica). */
  async removeTeam(team: TeamResponse) {
    const action = await this.teamRemoval.remove(team.id, team.name);
    if (!action) return;
    if (action === 'DISABLE') team.status = false;
    this.onTeamChanged({ id: team.id, action });
  }

  async enableTeamFromList(team: TeamResponse) {
    if (await this.teamRemoval.enable(team.id, team.name)) this.onTeamChanged({ id: team.id, action: 'ENABLE' });
  }


  onOnlyGlobalTeams(event: boolean) {
    // Review 24/10: al cambiar de modo no se arrastra un id del otro modo.
    if (event !== this.isGlobalTeams) this.selectedParticipantId = null;
    this.isGlobalTeams = event;
    this.clickedToOcultPlayers = true;
  }

  showFromOptional(idEvent: Event) {
    let id = (idEvent.target as HTMLInputElement).value;
    if (parseInt(id) != 0) {
      this.showParticipants(parseInt(id));
    }else{
      this.showParticipants(this.idSelected);
    }
  }


  showParticipants(id: number) {
    if ( id != this.idSelected){
      this.clickedToOcultPlayers = false;
      // Review 24/10: el participante de torneo del equipo anterior no sirve para el nuevo.
      this.selectedParticipantId = null;
    }
    this.idSelected = id;
    this.nameClicked = this.teamsGlobales.find((team) => team.id === id)?.name || '';
    this.indexSelectedAfter = this.teamsGlobalesInputFilter.findIndex((team) => team.id === id);
    this.bindingSelect = this.idSelected;
    this.colorSelected = this.teamsGlobales.find((team) => team.id === id)?.color || '';
  }

  /** Retest 24/10: sin resultados no queda el detalle del equipo anterior (riesgo de borrar el equivocado). */
  private clearSelection() {
    this.idSelected = 0; this.bindingSelect = 0; this.nameClicked = ''; this.colorSelected = '';
    this.indexSelectedAfter = -1; this.clickedToOcultPlayers = false; this.selectedParticipantId = null;
  }

  onParticipantSelected(id: number) {
    this.selectedParticipantId = id;
  }

  /** Review 24/10: en modo global el equipo sale de idSelected; el id global no se guarda como participante. */
  onGlobalPlayerSelected(_id: number) {
    this.selectedParticipantId = null;
  }
  

  searchTeams($event: Event) {
    this.applySearch(($event.target as HTMLInputElement).value);
  }

  /** Desktop: LIMPIAR (solo se ve con texto) vacía el buscador. */
  clearSearch() { this.applySearch(''); }

  private applySearch(text: string) {
    this.inputText = text;
    if (this.inputText === '') {
      this.teamsGlobalesInputFilter = this.teamsGlobales;
      this.indexSelectedAfter = this.teamsGlobales.findIndex((team) => team.id === this.idSelected);
    } else {
      this.teamsGlobalesInputFilter = this.teamsGlobales.filter((team) => matchesSearch(team.name, this.inputText));
    }
    // Retest 24/10: encabezado, jugadores y botones siempre del MISMO equipo visible.
    const next = reconcileSelection(this.teamsGlobalesInputFilter, this.idSelected);
    if (next === 0) this.clearSelection();
    else if (next !== this.idSelected) this.showParticipants(next);
    else this.indexSelectedAfter = this.teamsGlobalesInputFilter.findIndex((team) => team.id === next);
  }
  
  onCodeTournament(code: string) {
    this.codeTouranment = code;
    this.clickedToOcultPlayers = true;
  }

  onNameTournament(name: string) {
    this.nameTouranemt = name;
  }

  toDashboard(option:number) {
    switch (option) {
      case 1:
        this.dashBoardService.setActiveDashboardAdminComponent('dashboard');
        break;
      case 2:
        this.dashBoardService.setActiveDashboardAdminComponent('create-team');
        break;
    }
  }

}
