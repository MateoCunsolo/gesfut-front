import { featuredTournament, nextOpenMatch, standingsFromFull, tournamentChip, tournamentsCardLine } from './panel-insights';
import { TournamentResponseFull } from '../../core/models/tournamentResponse';
import { TournamentResponseShort } from '../../core/models/tournamentResponseShort';

function short(p: Partial<TournamentResponseShort>): TournamentResponseShort {
  return { code: 'A', name: 'Alfa', startDate: '', isFinished: false, isActive: true, haveParticipants: false, ...p };
}

describe('panel insights', () => {
  it('no dice En curso si todavía no hay calendario', () => {
    const chip = tournamentChip(short({ haveParticipants: false }));
    expect(chip.chip).toBe('En armado');
    expect(chip.line).toBe('Falta generar el calendario.');
  });

  it('reserva En curso para un torneo con fixture activo', () => {
    expect(tournamentChip(short({ haveParticipants: true })).chip).toBe('En curso');
    expect(tournamentChip(short({ haveParticipants: true, isFinished: true })).chip).toBe('Finalizado');
  });

  it('elige el último retomado y arma la línea honesta de Mis torneos', () => {
    const list = [
      short({ code: 'A', name: 'Alfa', haveParticipants: true }),
      short({ code: 'B', name: 'Liga del Barrio', haveParticipants: false }),
    ];
    const featured = featuredTournament(list, 'B');
    expect(featured?.code).toBe('B');
    expect(tournamentsCardLine(featured, 2)).toBe('Liga del Barrio · falta generar el calendario');
    expect(tournamentsCardLine(null, 0)).toBe('Todavía no creaste un torneo');
  });

  it('devuelve el próximo partido real y no inventa filas si no hay participantes', () => {
    const full = {
      name: 'Liga',
      code: 'A',
      startDate: '',
      manager: '',
      isFinished: false,
      haveParticipants: true,
      participants: [],
      matchDays: [
        { idMatchDay: 1, numberOfMatchDay: 1, isFinished: true, mvpPlayer: '', isPlayOff: false, matches: [
          { id: 1, homeTeam: 'A', awayTeam: 'B', numberOfMatchDay: 1, homeGoals: 1, awayGoals: 0, events: [], isFinished: true, dateTime: '', description: '', mvpPlayer: '', vsMatchIdWhoWin: 0 },
        ] },
        { idMatchDay: 2, numberOfMatchDay: 2, isFinished: false, mvpPlayer: '', isPlayOff: false, matches: [
          { id: 2, homeTeam: 'C', awayTeam: 'D', numberOfMatchDay: 2, homeGoals: 0, awayGoals: 0, events: [], isFinished: false, dateTime: '2026-12-10T20:00:00', description: '', mvpPlayer: '', vsMatchIdWhoWin: 0 },
        ] },
      ],
    } as TournamentResponseFull;
    const next = nextOpenMatch(full);
    expect(next?.id).toBe(2);
    expect(next?.homeTeam).toBe('C');
    expect(standingsFromFull(full)).toEqual([]);
  });
});
