import { TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { HeaderComponent } from './header.component';

/** H-1: «Volver al panel central» no cambia la vista del torneo hasta que el guard (canDeactivate) deja salir. */
describe('HeaderComponent · Volver al panel central (H-1)', () => {
  function setup(navigation: Promise<boolean>, canLeaveView: boolean | Promise<boolean> = true) {
    const haveParticipants = new BehaviorSubject<boolean>(false);
    const dashboard = jasmine.createSpyObj('DashboardService', ['setActiveTournamentComponent', 'setActiveDashboardAdminComponent', 'canLeaveView']);
    dashboard.canLeaveView.and.returnValue(canLeaveView);
    dashboard.haveParticipants$ = haveParticipants.asObservable();
    const tournaments = jasmine.createSpyObj('TournamentService', ['setTeamsToInitTournament', 'setDateToInitTournament', 'setNewTeamToInitTournament']);
    const router = jasmine.createSpyObj('Router', ['navigateByUrl']);
    router.navigateByUrl.and.returnValue(navigation);
    const header = TestBed.runInInjectionContext(() => new HeaderComponent(tournaments, {} as never, router, {} as never, dashboard));
    header.isRouteTorunament = true;
    header.lastTournamentClickedName = 'Liga';
    return { header, dashboard, router, haveParticipants };
  }

  it('si el guard cancela (o Esc) no toca la vista del torneo ni el encabezado', async () => {
    const { header, dashboard, router } = setup(Promise.resolve(false));
    header.changeComponent('dashboard-principal');
    await Promise.resolve(); await Promise.resolve();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/admin');
    expect(dashboard.setActiveTournamentComponent).not.toHaveBeenCalled();
    expect(dashboard.setActiveDashboardAdminComponent).not.toHaveBeenCalled();
    expect(header.isRouteTorunament).toBeTrue();
    expect(header.lastTournamentClickedName).toBe('Liga');
  });

  it('si la navegacion se concreta sale al panel como siempre', async () => {
    const { header, dashboard } = setup(Promise.resolve(true));
    header.changeComponent('dashboard-principal');
    await Promise.resolve(); await Promise.resolve();
    expect(dashboard.setActiveTournamentComponent).toHaveBeenCalledWith('dashboard');
    expect(dashboard.setActiveDashboardAdminComponent).toHaveBeenCalledWith('dashboard');
    expect(header.isRouteTorunament).toBeFalse();
    expect(header.lastTournamentClickedName).toBe('');
  });

  it('las demas secciones no navegan ni esperan', () => {
    const { header, dashboard, router } = setup(Promise.resolve(true));
    header.changeComponent('dashboard');
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(dashboard.setActiveTournamentComponent).toHaveBeenCalledWith('dashboard');
  });

  it('si la navegacion falla no rompe el flujo: loguea y no cambia la vista', async () => {
    const spy = spyOn(console, 'error');
    const { header, dashboard } = setup(Promise.reject(new Error('boom')));
    header.changeComponent('dashboard-principal');
    for (let i = 0; i < 4; i++) await Promise.resolve();
    expect(spy).toHaveBeenCalled();
    expect(dashboard.setActiveTournamentComponent).not.toHaveBeenCalled();
    expect(dashboard.setActiveDashboardAdminComponent).not.toHaveBeenCalled();
    expect(header.isRouteTorunament).toBeTrue();
  });

  it('no acumula suscripciones a haveParticipants$ con cada clic', async () => {
    const { header, dashboard, haveParticipants } = setup(Promise.resolve(true));
    header.changeComponent('dashboard');
    header.changeComponent('dashboard');
    header.changeComponent('dashboard');
    dashboard.setActiveTournamentComponent.calls.reset();
    haveParticipants.next(true);
    expect(dashboard.setActiveTournamentComponent).toHaveBeenCalledTimes(1);
    expect(dashboard.setActiveTournamentComponent).toHaveBeenCalledWith('recap');
  });

  describe('wordmark «GESFUT» (goHome)', () => {
    const flush = async () => { for (let i = 0; i < 4; i++) await Promise.resolve(); };

    it('cancelar (o Esc): no cambia la vista del torneo', async () => {
      const { header, dashboard } = setup(Promise.resolve(true), Promise.resolve(false));
      header.goHome();
      await flush();
      expect(dashboard.canLeaveView).toHaveBeenCalled();
      expect(dashboard.setActiveTournamentComponent).not.toHaveBeenCalled();
      expect(dashboard.setActiveDashboardAdminComponent).not.toHaveBeenCalled();
    });

    it('confirmar: cambia la vista como siempre', async () => {
      const { header, dashboard } = setup(Promise.resolve(true), Promise.resolve(true));
      header.goHome();
      await flush();
      expect(dashboard.setActiveTournamentComponent).toHaveBeenCalledWith('dashboard');
      expect(dashboard.setActiveDashboardAdminComponent).toHaveBeenCalledWith('dashboard');
    });

    it('sin cambios pendientes (o sin editor): cambia la vista sin esperar dialogo', async () => {
      const { header, dashboard, router } = setup(Promise.resolve(true), true);
      header.goHome();
      await flush();
      expect(dashboard.setActiveTournamentComponent).toHaveBeenCalledWith('dashboard');
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });
  });
});
