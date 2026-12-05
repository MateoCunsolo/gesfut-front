import { Router } from '@angular/router';
import { SessionService } from '../../core/services/manager/session.service';
import { Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { Subscription } from 'rxjs';
import { UserComponent } from '../../shared/user/user.component';
import { DashboardService } from '../../core/services/dashboard.service';
import { ActivatedRoute } from '@angular/router';
import { TournamentService } from '../../core/services/tournament/tournament.service';
import { TeamResponse } from '../../core/models/teamResponse';

@Component({
  selector: 'app-header',
  imports: [UserComponent],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'] // Cambiado 'styleUrl' a 'styleUrls'
})
export class HeaderComponent {
  lastTournamentClickedName: string = '';
  isLoggedIn: boolean = false;
  isRouteTorunament: boolean = false;
  name: string = '';
  noIsAdmin: boolean = true;
  guest: boolean = false;
  code: string = '';
  private readonly destroyRef = inject(DestroyRef);
  /** Una sola suscripcion a haveParticipants$: la ultima vista pedida gana y no se acumulan con cada clic. */
  private viewSub?: Subscription;

  constructor( private tournamentService: TournamentService,private sessionService: SessionService, private route: Router, private activatedRoute: ActivatedRoute, private dashboardService: DashboardService) { }

  changeComponent(component: string) {
    this.tournamentService.setTeamsToInitTournament([]);
    this.tournamentService.setDateToInitTournament({ date: '', days: 0, minutes: 0 });
    const recetTeam = {} as TeamResponse;
    this.tournamentService.setNewTeamToInitTournament(recetTeam)
    if (component === 'dashboard-principal') {
      component = 'dashboard';
      // H-1: el guard (canDeactivate de load-result) pregunta durante la navegacion. Nada cambia (ni el panel ni la vista del torneo)
      // si se cancela (o Esc): queda en load-result con los cambios intactos. Un error de navegacion tampoco cambia la vista.
      this.route.navigateByUrl('/admin').then(left => {
        if (!left) return;
        this.dashboardService.setActiveDashboardAdminComponent(component);
        this.isRouteTorunament = false;
        this.lastTournamentClickedName = '';
        this.showTournamentComponent(component);
      }).catch(error => console.error('No se pudo volver al panel central', error));
      return;
    }
    this.showTournamentComponent(component);
    this.dashboardService.setActiveDashboardAdminComponent(component);
  }

  /** Wordmark «GESFUT»: no navega, cambia la vista; antes pregunta (load-result con cambios) y solo cambia si deja salir. */
  goHome() {
    void Promise.resolve(this.dashboardService.canLeaveView()).then(canLeave => {
      if (canLeave) this.changeComponent('dashboard');
    });
  }

  private showTournamentComponent(component: string) {
    this.viewSub?.unsubscribe();
    this.viewSub = this.dashboardService.haveParticipants$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (response: boolean) => {
        if (response) {
          this.dashboardService.setActiveTournamentComponent('recap');
        } else {
          this.dashboardService.setActiveTournamentComponent(component);
        }
      }
    });
  }


  routeActive(): boolean {
    let flag: boolean = false;
    if (this.route.url.includes('tournaments')) {
      flag = true;
    }
    return flag;
  }


  ngOnInit(): void {

    this.route.events.subscribe(() => {
      if (this.route.url.includes('verify-email')) {
        this.guest = false;
      }else{
        const match = this.route.url.match(/\/([^/]+)$/);
        this.code = match ? match[1] : '';
        if (this.code.length > 0) {
          this.guest = true;
        } else {
          this.guest = false;
        }
      }
    });

    if (this.route.url.includes('admin') && !this.route.url.includes('tournaments')) {
      this.isRouteTorunament = false;
      this.noIsAdmin = false;
    } else {
      this.dashboardService.getNameTournament$.subscribe({
        next: (response: string) => {
          this.lastTournamentClickedName = response;
          this.isRouteTorunament = true
        }
      });
    }

    this.sessionService.userLoginOn.subscribe((loggedIn) => {
      this.isLoggedIn = loggedIn;
    });
    this.sessionService.userData.subscribe((userData) => {
      this.name = userData.name;
    });

  }

  onLogin(): void {
    this.route.navigateByUrl('/auth/login');
  }
}
