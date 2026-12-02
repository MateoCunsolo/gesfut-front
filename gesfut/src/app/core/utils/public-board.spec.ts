import { MatchDayResponse, MatchResponse, ParticipantResponse } from '../models/tournamentResponse';
import {
  currentDayIndex, dayCountLabel, dayPercent, extractTournamentCode, formatDiff, formatKickoff, initialsOf,
  matchProgress, sortedMatches, standingRows, standingsUpTo, venueOf,
} from './public-board';

function match(partial: Partial<MatchResponse>): MatchResponse {
  return { id: 1, homeTeam: 'A', awayTeam: 'B', numberOfMatchDay: 0, homeGoals: 0, awayGoals: 0, events: [], isFinished: false, dateTime: '', description: '', mvpPlayer: '', vsMatchIdWhoWin: 0, ...partial };
}
function day(n: number, matches: MatchResponse[], extra: Partial<MatchDayResponse> = {}): MatchDayResponse {
  return { idMatchDay: n + 1, numberOfMatchDay: n, isFinished: matches.length > 0 && matches.every(m => m.isFinished), mvpPlayer: '', isPlayOff: false, matches, ...extra };
}

describe('public-board', () => {
  it('fecha actual: la primera sin cerrar, o la última si todas están cerradas', () => {
    const done = day(0, [match({ isFinished: true })]);
    const open = day(1, [match({})]);
    expect(currentDayIndex([done, open])).toBe(1);
    expect(currentDayIndex([done, done])).toBe(1);
    expect(currentDayIndex([])).toBe(-1);
  });

  it('progreso y etiquetas de fecha ignoran las fechas libres', () => {
    const bye = match({ homeTeam: 'Free', awayTeam: 'C' });
    const d = day(0, [match({ isFinished: true }), match({}), bye]);
    expect(matchProgress([d])).toEqual({ played: 1, total: 2 });
    expect(dayPercent(d)).toBe(50);
    expect(dayCountLabel(d)).toBe('1 de 2 jugados');
    expect(dayCountLabel(day(1, [match({ isFinished: true }), match({ isFinished: true })]))).toBe('2 partidos');
  });

  it('horario, cancha e iniciales', () => {
    expect(formatKickoff('2026-11-21 16:00')?.label).toBe('Sáb 21/11 \u00b7 16:00');
    expect(formatKickoff('')).toBeNull();
    expect(venueOf('2')).toBe('Cancha 2');
    expect(venueOf('Cancha 1')).toBe('Cancha 1');
    expect(venueOf(null)).toBe('');
    expect(initialsOf('Los Pibes')).toBe('LP');
  });

  it('ordena por horario con los sin horario al final', () => {
    const late = match({ id: 1, dateTime: '2026-11-22 18:00' });
    const none = match({ id: 2 });
    const early = match({ id: 3, dateTime: '2026-11-21 16:00' });
    expect(sortedMatches(day(0, [late, none, early])).map(m => m.id)).toEqual([3, 1, 2]);
  });

  it('tabla: DG con signo, posición por orden y «hasta la fecha»', () => {
    const team = (id: number, gf: number, gc: number): ParticipantResponse => ({ idParticipant: id, idTeam: id, name: 'T' + id, isActive: true, playerParticipants: [], statistics: { points: 3, matchesPlayed: 1, wins: 1, draws: 0, losses: 0, goalsFor: gf, goalsAgainst: gc } });
    const rows = standingRows([team(1, 5, 1), team(2, 1, 4), team(3, 2, 2)]);
    expect(rows.map(r => r.position)).toEqual([1, 2, 3]);
    expect(rows.map(r => formatDiff(r.diff))).toEqual(['+4', '\u22123', '0']);
    expect(standingsUpTo([day(0, [match({ isFinished: true })]), day(1, [match({})])])).toBe(1);
    expect(standingsUpTo([day(0, [match({})])])).toBeNull();
  });

  it('reconoce el código solo o dentro de un link', () => {
    const code = '0f3a1c2e-1b2c-4d5e-8f90-a1b2c3d4e5f6';
    expect(extractTournamentCode(code)).toBe(code);
    expect(extractTournamentCode('https://gesfut.site/' + code.toUpperCase() + '/tabla')).toBe(code);
    expect(extractTournamentCode('NOEXISTE')).toBeNull();
    expect(extractTournamentCode('')).toBeNull();
  });
});
