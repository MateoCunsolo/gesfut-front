import { MatchDayResponse, MatchResponse } from '../models/tournamentResponse';
import { currentDayIndex, dayPercent, dayState, formatDayRange, formatKickoff, goalDiffLabel, matchProgress, pendingLabel, recentForm, timelineOrder, venueOf } from './tournament-board';

function match(id: number, home: string, away: string, finished: boolean, hg = 0, ag = 0, dateTime = '', description = ''): MatchResponse {
  return { id, homeTeam: home, awayTeam: away, numberOfMatchDay: 0, homeGoals: hg, awayGoals: ag, events: [], isFinished: finished, dateTime, description, mvpPlayer: '', vsMatchIdWhoWin: 0 };
}
function day(n: number, isFinished: boolean, matches: MatchResponse[], isPlayOff = false): MatchDayResponse {
  return { idMatchDay: n + 1, numberOfMatchDay: n, isFinished, mvpPlayer: '', isPlayOff, matches };
}

describe('tournament-board (D5)', () => {
  const days = [
    day(0, true, [match(1, 'A', 'B', true, 2, 0), match(2, 'C', 'D', true, 1, 1)]),
    day(1, false, [match(3, 'A', 'C', true, 0, 1), match(4, 'B', 'D', false)]),
    day(2, false, [match(5, 'A', 'D', false), match(6, 'B', 'C', false)]),
  ];

  it('elige la primera fecha sin cerrar como actual y ordena el timeline', () => {
    expect(currentDayIndex(days)).toBe(1);
    expect(timelineOrder(days)).toEqual([1, 2, 0]);
    expect(currentDayIndex([])).toBe(-1);
    expect(currentDayIndex(days.map(d => ({ ...d, isFinished: true })))).toBe(2);
  });

  it('calcula estado, avance y progreso sin contar fechas libres', () => {
    expect(dayState(days[0])).toBe('complete');
    expect(dayState(days[1])).toBe('curso');
    expect(dayState(days[2])).toBe('pending');
    expect(dayPercent(days[1])).toBe(50);
    const withBye = [day(0, false, [match(1, 'A', 'Free', false), match(2, 'B', 'C', true, 1, 0)])];
    expect(matchProgress(withBye)).toEqual({ played: 1, total: 1 });
    expect(matchProgress(days)).toEqual({ played: 3, total: 6 });
    expect(pendingLabel(days[1])).toBe('1 partido por jugar');
    expect(pendingLabel(days[2])).toBe('2 partidos por jugar');
    expect(pendingLabel(days[0])).toBe('Todos los partidos jugados');
  });

  it('arma la racha de los ultimos partidos de liga', () => {
    expect(recentForm('A', days)).toEqual(['G', 'P']);
    expect(recentForm('D', days)).toEqual(['E']);
    expect(recentForm('A', days, 1)).toEqual(['P']);
    expect(recentForm('Z', days)).toEqual([]);
  });

  it('formatea diferencia de gol, horario y cancha', () => {
    expect(goalDiffLabel(5, 1)).toBe('+4');
    expect(goalDiffLabel(2, 2)).toBe('0');
    expect(goalDiffLabel(1, 4)).toBe('\u22123');
    expect(venueOf('2')).toBe('Cancha 2');
    expect(venueOf('Cancha 3')).toBe('Cancha 3');
    expect(venueOf(null)).toBe('');
  });

  it('formatea el horario en hora argentina y el rango de la fecha', () => {
    const sat = 'sáb 21 de nov 2026 | 16:00 hs';
    const sun = 'dom 22 de nov 2026 | 18:00 hs';
    expect(formatKickoff(sat)?.label).toBe('Sáb 21/11 \u00b7 16:00');
    expect(formatKickoff('')).toBeNull();
    expect(formatDayRange(day(0, false, [match(1, 'A', 'B', false, 0, 0, sat), match(2, 'C', 'D', false, 0, 0, sun)]))).toBe('Sáb 21 y dom 22/11');
    expect(formatDayRange(day(0, false, [match(1, 'A', 'B', false, 0, 0, sat)]))).toBe('Sáb 21/11');
    expect(formatDayRange(day(0, false, [match(1, 'A', 'B', false)]))).toBe('');
  });
});
