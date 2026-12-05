import { DashboardService } from './dashboard.service';

describe('DashboardService · canLeaveView (H-1)', () => {
  it('sin vista registrada deja salir', () => {
    expect(new DashboardService().canLeaveView()).toBeTrue();
  });

  it('consulta la vista registrada y deja de hacerlo al des-registrarla', async () => {
    const service = new DashboardService();
    const unregister = service.registerViewLeaveCheck(() => Promise.resolve(false));
    expect(await service.canLeaveView()).toBeFalse();
    unregister();
    expect(service.canLeaveView()).toBeTrue();
  });

  it('un des-registro viejo no pisa la vista nueva', async () => {
    const service = new DashboardService();
    const oldUnregister = service.registerViewLeaveCheck(() => false);
    service.registerViewLeaveCheck(() => true);
    oldUnregister();
    expect(await service.canLeaveView()).toBeTrue();
  });
});
