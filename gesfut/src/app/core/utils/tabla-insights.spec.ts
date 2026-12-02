import { MatchDayResponse, MatchResponse, ParticipantResponse } from '../models/tournamentResponse';
import { bandCurrentIndex, bandDayPercent, bandProgress, bestDefense, esDecimal, goalDiffLabel, initialsOf, kickoffLabel, matchMeta, previewMatches, recentForm, tableSummary, venueLabel } from './tabla-insights';
import { whatsappMessage } from './share-actions';

function match(id: number, home: string, away: string, finished: boolean, hg = 0, ag = 0, dateTime = '', description = ''): MatchResponse {
  return { id, homeTeam: home, awayTeam: away, numberOfMatchDay: 0, homeGoals: hg, awayGoals: ag, events: [], isFinished: finished, dateTime, description, mvpPlayer: '', vsMatchIdWhoWin: 0 };
}
function day(n: number, isFinished: boolean, matches: MatchResponse[], isPlayOff = false): MatchDayResponse {
  return { idMatchDay: n + 1, numberOfMatchDay: n, isFinished, mvpPlayer: '', isPlayOff, matches };
}
function team(id: number, name: string, mp: number, gf: number, ga: number): ParticipantResponse {
  return { idParticipant: id, idTeam: id, name, isActive: true, playerParticipants: [], statistics: { points: 0, matchesPlayed: mp, wins: 0, draws: 0, losses: 0, goalsFor: gf, goalsAgainst: ga } };
}

describe('tabla-insights (tanda 3a)', () => {
  const days = [
    day(0, true, [match(1, 'A', 'B', true, 2, 0), match(2, 'C', 'D', true, 1, 1)]),
    day(1, false, [match(3, 'A', 'C', true, 0, 1), match(4, 'B', 'D', false)]),
    day(2, false, [match(5, 'A', 'D', false), match(6, 'B', 'C', false)]),
  ];

  it('elige la primera fecha sin cerrar como actual y cuenta partidos sin fechas libres', () => {
    expect(bandCurrentIndex(days)).toBe(1);
    expect(bandCurrentIndex([])).toBe(-1);
    expect(bandCurrentIndex(days.map(d => ({ ...d, isFinished: true })))).toBe(2);
    expect(bandProgress(days)).toEqual({ played: 3, total: 6 });
    const withBye = [day(0, false, [match(1, 'A', 'Free', false), match(2, 'B', 'C', true, 1, 0)])];
    expect(bandProgress(withBye)).toEqual({ played: 1, total: 1 });
    expect(bandDayPercent(days[0])).toBe(100);
    expect(bandDayPercent(days[1])).toBe(50);
    expect(bandDayPercent(days[2])).toBe(0);
  });

  it('arma la racha con los últimos partidos de liga jugados, el más viejo primero', () => {
    expect(recentForm('A', days)).toEqual(['G', 'P']);
    expect(recentForm('D', days)).toEqual(['E']);
    expect(recentForm('A', days, 1)).toEqual(['P']);
    expect(recentForm('Nadie', days)).toEqual([]);
    expect(recentForm('A', [day(0, true, [match(1, 'A', 'B', true, 3, 0)], true)])).toEqual([]);
  });

  it('formatea diferencia de gol, iniciales y decimales', () => {
    expect(goalDiffLabel(5, 1)).toBe('+4');
    expect(goalDiffLabel(1, 4)).toBe('\u22123');
    expect(goalDiffLabel(2, 2)).toBe('0');
    expect(initialsOf('Los Pibes')).toBe('LP');
    expect(initialsOf('  central  barrio del sur ')).toBe('CB');
    expect(esDecimal(2.2)).toBe('2,2');
    expect(esDecimal(1 / 3, 2)).toBe('0,33');
    expect(esDecimal(3)).toBe('3');
  });

  it('resume el torneo solo con datos reales', () => {
    const s = tableSummary({ participants: [team(1, 'A', 3, 5, 1), team(2, 'B', 3, 4, 4), team(3, 'C', 0, 0, 0)], matchDays: days });
    expect(s.goals).toBe(5);
    expect(s.played).toBe(3);
    expect(s.total).toBe(6);
    expect(s.average).toBeCloseTo(5 / 3, 5);
    expect(s.bestAttack).toEqual({ team: 'A', goalsFor: 5 });
    expect(s.bestDiff?.label).toBe('+4');
    expect(s.pendingNote).toBe('Faltan 3 partidos por jugar');
    expect(s.upToDay).toBe(2);
    const empty = tableSummary({ participants: [], matchDays: [] });
    expect(empty.bestAttack).toBeNull();
    expect(empty.average).toBe(0);
    expect(empty.upToDay).toBe(0);
    const done = tableSummary({ participants: [], matchDays: [day(0, true, [match(1, 'A', 'B', true, 1, 0)])] });
    expect(done.pendingNote).toBe('No quedan partidos pendientes');
    const one = tableSummary({ participants: [], matchDays: [day(0, false, [match(1, 'A', 'B', false)])] });
    expect(one.pendingNote).toBe('Falta A vs B');
  });

  it('elige la valla menos vencida por promedio y sin contar equipos que no jugaron', () => {
    expect(bestDefense([])).toBeNull();
    expect(bestDefense([team(1, 'A', 0, 0, 0)])).toBeNull();
    const best = bestDefense([team(1, 'A', 3, 5, 4), team(2, 'B', 3, 5, 1), team(3, 'C', 0, 0, 0)]);
    expect(best?.team).toBe('B');
    expect(best?.goalsAgainst).toBe(1);
    expect(best?.average).toBeCloseTo(1 / 3, 5);
  });

  it('formatea horario, cancha y metadatos del partido para la vista previa', () => {
    expect(kickoffLabel('sáb 21 de nov 2026 | 16:00 hs')).toBe('Sáb 21/11 \u00b7 16:00');
    expect(kickoffLabel('2026-11-22T18:00:00')).toBe('Dom 22/11 \u00b7 18:00');
    expect(kickoffLabel(null)).toBeNull();
    expect(kickoffLabel('cualquier cosa')).toBeNull();
    expect(venueLabel('2')).toBe('Cancha 2');
    expect(venueLabel('Cancha 3')).toBe('Cancha 3');
    expect(venueLabel('  ')).toBe('');
    expect(matchMeta({ isFinished: true, dateTime: '2026-11-21T16:00:00', description: '1' })).toBe('Finalizado \u00b7 Sáb 21/11 \u00b7 16:00 \u00b7 Cancha 1');
    expect(matchMeta({ isFinished: false, dateTime: '', description: '' })).toBe('Programado \u00b7 Sin horario');
  });

  it('muestra el último partido jugado y el próximo, sin fechas libres', () => {
    expect(previewMatches(days).map(m => m.id)).toEqual([3, 4]);
    expect(previewMatches([])).toEqual([]);
    expect(previewMatches([day(0, true, [match(1, 'A', 'B', true, 1, 0), match(2, 'C', 'Free', true, 0, 0)])]).map(m => m.id)).toEqual([1]);
  });

  it('arma el mismo mensaje de WhatsApp que el link de compartir', () => {
    expect(whatsappMessage('LB01', 'Liga del Barrio', 'https://gesfut.site')).toBe('Seguí el torneo Liga del Barrio en Gesfut: https://gesfut.site/LB01');
    expect(whatsappMessage('LB01', '', 'https://gesfut.site')).toBe('Seguí el torneo en Gesfut: https://gesfut.site/LB01');
  });
});