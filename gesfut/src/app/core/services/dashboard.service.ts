import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { MatchResponse } from '../models/tournamentResponse';

@Injectable({
  providedIn: 'root'
})
export class DashboardService {

  private activeTournamentComponentSubject = new BehaviorSubject<string>('dashboard');
  activeTournamentComponent$ = this.activeTournamentComponentSubject.asObservable();

  private activeDashboardAdminComponentSubject = new BehaviorSubject<string>('dashboard');
  activeDashboardAdminComponent$ = this.activeDashboardAdminComponentSubject.asObservable();

  private haveParticipantsSubject = new BehaviorSubject<boolean>(false);
  haveParticipants$ = this.haveParticipantsSubject.asObservable();

  private getNameTournamentSubject = new BehaviorSubject<string>('');
  getNameTournament$ = this.getNameTournamentSubject.asObservable();

  setActiveTournamentComponent(component: string) {
    this.activeTournamentComponentSubject.next(component);
    requestAnimationFrame(() => window.scrollTo({top: 0, behavior: 'instant'}));
  }

  setActiveDashboardAdminComponent(component: string) {
    this.activeDashboardAdminComponentSubject.next(component);
    requestAnimationFrame(() => window.scrollTo({top: 0, behavior: 'instant'}));
  }

  /**
   * H-1: la vista activa puede pedir confirmacion antes de que un control del shell (p. ej. el wordmark del header mobile) cambie la vista
   * sin navegar. Reusa canLeave() del mismo editor que ya consulta el canDeactivate de la ruta. Devuelve el des-registro.
   */
  private viewLeaveCheck: (() => boolean | Promise<boolean>) | null = null;

  registerViewLeaveCheck(check: () => boolean | Promise<boolean>): () => void {
    this.viewLeaveCheck = check;
    return () => { if (this.viewLeaveCheck === check) this.viewLeaveCheck = null; };
  }

  canLeaveView(): boolean | Promise<boolean> {
    return this.viewLeaveCheck ? this.viewLeaveCheck() : true;
  }

  setHaveParticipants(thereAre: boolean) {
    this.haveParticipantsSubject.next(thereAre);
  }

  setNameTournament(name: string) {
    this.getNameTournamentSubject.next(name);
  }

}
