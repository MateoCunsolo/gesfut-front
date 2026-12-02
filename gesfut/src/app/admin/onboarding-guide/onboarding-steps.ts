export type OnboardingStepId = 'tournament' | 'teams' | 'fixture' | 'share';

export interface OnboardingStep {
  id: OnboardingStepId;
  title: string;
  help: string;
  done: boolean;
}

export interface OnboardingTournament {
  code: string;
  name: string;
  haveParticipants: boolean;
}

export interface BuildOnboardingStepsInput {
  teamCount: number;
  tournaments: OnboardingTournament[];
  selectedForPending: number;
  sharedCodes: ReadonlySet<string>;
}

/** Armá la guía de 4 pasos con el estado real (sin inventar datos). */
export function buildOnboardingSteps(input: BuildOnboardingStepsInput): OnboardingStep[] {
  const list = input.tournaments ?? [];
  const teamCount = Math.max(0, input.teamCount || 0);
  const selected = Math.max(0, input.selectedForPending || 0);
  const hasTournament = list.length > 0;
  const withFixture = list.filter(t => t.haveParticipants);
  const pending = list.find(t => !t.haveParticipants);
  const fixtureDone = withFixture.length > 0;
  const teamsDone = fixtureDone || (hasTournament && selected >= 2);
  const shareDone = fixtureDone && withFixture.some(t => input.sharedCodes.has(t.code));

  const named = pending ?? list[0];
  let tournamentHelp = 'Ponéle un nombre. Después le sumás los equipos.';
  if (hasTournament && named?.name) tournamentHelp = named.name + ' ya tiene nombre.';
  else if (hasTournament) tournamentHelp = 'Tu torneo ya tiene nombre.';

  let teamsHelp = 'Van a este torneo. Podés crearlos uno por uno o importarlos desde un Excel.';
  if (teamsDone) {
    const ready = fixtureDone ? teamCount : selected;
    teamsHelp = ready === 1
      ? 'Hay 1 equipo listo para el calendario.'
      : 'Hay ' + ready + ' equipos listos para el calendario.';
  } else if (hasTournament && teamCount > 0) {
    teamsHelp = 'Tenés equipos cargados. Falta sumarlos al torneo.';
  }

  let fixtureHelp = 'Elegí los equipos y se arman las fechas.';
  if (fixtureDone) fixtureHelp = 'El calendario ya está generado.';
  else if (hasTournament) fixtureHelp = 'El torneo ya está creado. Falta generar el calendario.';

  const shareHelp = 'Mandales el link a los equipos para que vean el fixture, la tabla y los resultados.';

  return [
    { id: 'tournament', title: 'Creá tu torneo', help: tournamentHelp, done: hasTournament },
    { id: 'teams', title: 'Cargá al menos 2 equipos', help: teamsHelp, done: teamsDone },
    { id: 'fixture', title: 'Generá el calendario', help: fixtureHelp, done: fixtureDone },
    { id: 'share', title: 'Compartí el torneo', help: shareHelp, done: shareDone },
  ];
}

export function currentStepId(steps: OnboardingStep[]): OnboardingStepId | null {
  return steps.find(s => !s.done)?.id ?? null;
}

export function countRealTeams(teams: { name?: string | null }[] | null | undefined): number {
  return (teams ?? []).filter(t => (t.name ?? '').toUpperCase() !== 'FREE').length;
}
