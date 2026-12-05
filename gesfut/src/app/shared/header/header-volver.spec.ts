import { BehaviorSubject } from 'rxjs';
import { HeaderComponent } from './header.component';

/** H-1: «Volver al panel central» no cambia la vista del torneo hasta que el guard (canDeactivate) deja salir. */
describe('HeaderComponent · Volver al panel central (H-1)', () => {
  function setup(navigation: Promise<boolean>) {
    const haveParticipants = new BehaviorSubject<boolean>(false);
    const dashboard = jasmine.createSpyObj('DashboardService', ['setActiveTournamentComponent', 'setActiveDashboardAdminComponent']);
    dashboard.haveParticipants$ = haveParticipants.asObservable();
    const tournaments = jasmine.createSpyObj('TournamentService', ['setTeamsToInitTournament', 'setDateToInitTournament', 'setNewTeamToInitTournament']);
    const router = jasmine.createSpyObj('Router', ['navigateByUrl']);
    router.navigateByUrl.and.returnValue(navigation);
    const header = new HeaderComponent(tournaments, {} as never, router, {} as never, dashboard);
    header.isRouteTorunament = true;
    header.lastTournamentClickedName = 'Liga';
    return { header, dashboard, router };
  }

  it('si el guard cancela (o Esc) no toca la vista del torneo ni el encabezado', async () => {
    const { header, dashboard, router } = setup(Promise.resolve(false));
    header.changeComponent('dashboard-principal');
    await Promise.resolve(); await Promise.resolve();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/admin');
    expect(dashboard.setActiveTournamentComponent).not.toHaveBeenCalled();
    expect(header.isRouteTorunament).toBeTrue();
    expect(header.lastTournamentClickedName).toBe('Liga');
  });

  it('si la navegacion se concreta sale al panel como siempre', async () => {
    const { header, dashboard } = setup(Promise.resolve(true));
    header.changeComponent('dashboard-principal');
    await Promise.resolve(); await Promise.resolve();
    expect(dashboard.setActiveTournamentComponent).toHaveBeenCalledWith('dashboard');
    expect(header.isRouteTorunament).toBeFalse();
    expect(header.lastTournamentClickedName).toBe('');
  });

  it('las demas secciones no navegan ni esperan', () => {
    const { header, dashboard, router } = setup(Promise.resolve(true));
    header.changeComponent('dashboard');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(dashboard.setActiveTournamentComponent).toHaveBeenCalledWith('dashboard');
  });
});
