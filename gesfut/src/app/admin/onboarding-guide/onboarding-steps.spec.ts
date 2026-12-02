import { buildOnboardingSteps, countRealTeams, currentStepId } from './onboarding-steps';

describe('buildOnboardingSteps', () => {
  const empty = { teamCount: 0, tournaments: [], selectedForPending: 0, sharedCodes: new Set<string>() };

  it('arranca en Crear torneo cuando no hay nada', () => {
    const steps = buildOnboardingSteps(empty);
    expect(steps.map(s => s.id)).toEqual(['tournament', 'teams', 'fixture', 'share']);
    expect(steps.every((s, i) => i === 0 ? !s.done : !s.done)).toBeTrue();
    expect(currentStepId(steps)).toBe('tournament');
    expect(steps[0].help).toContain('Ponéle un nombre');
  });

  it('marca el torneo hecho y pide elegir equipos aunque haya equipos sueltos', () => {
    const steps = buildOnboardingSteps({
      ...empty,
      teamCount: 4,
      tournaments: [{ code: 'AB12', name: 'Liga del Barrio', haveParticipants: false }],
      selectedForPending: 0,
    });
    expect(steps[0].done).toBeTrue();
    expect(steps[0].help).toBe('Liga del Barrio ya tiene nombre.');
    expect(steps[1].done).toBeFalse();
    expect(steps[1].help).toBe('Tenés equipos cargados. Falta sumarlos al torneo.');
    expect(currentStepId(steps)).toBe('teams');
    expect(steps[2].help).toBe('El torneo ya está creado. Falta generar el calendario.');
  });

  it('da por hecho equipos solo cuando ya hay 2 elegidos para el torneo pendiente', () => {
    const steps = buildOnboardingSteps({
      ...empty,
      teamCount: 4,
      tournaments: [{ code: 'AB12', name: 'Liga del Barrio', haveParticipants: false }],
      selectedForPending: 4,
    });
    expect(steps[1].done).toBeTrue();
    expect(steps[1].help).toBe('Hay 4 equipos listos para el calendario.');
    expect(currentStepId(steps)).toBe('fixture');
  });

  it('avanza a compartir cuando hay calendario y todavía no se compartió', () => {
    const steps = buildOnboardingSteps({
      ...empty,
      teamCount: 4,
      tournaments: [{ code: 'AB12', name: 'Liga del Barrio', haveParticipants: true }],
      selectedForPending: 0,
    });
    expect(steps[2].done).toBeTrue();
    expect(steps[3].done).toBeFalse();
    expect(currentStepId(steps)).toBe('share');
  });

  it('completa la guía cuando el link ya se compartió', () => {
    const steps = buildOnboardingSteps({
      ...empty,
      teamCount: 4,
      tournaments: [{ code: 'AB12', name: 'Liga del Barrio', haveParticipants: true }],
      sharedCodes: new Set(['AB12']),
    });
    expect(steps.every(s => s.done)).toBeTrue();
    expect(currentStepId(steps)).toBeNull();
  });
});

describe('countRealTeams', () => {
  it('ignora el equipo FREE', () => {
    expect(countRealTeams([{ name: 'Alfa' }, { name: 'FREE' }, { name: 'Beta' }])).toBe(2);
    expect(countRealTeams([])).toBe(0);
  });
});
