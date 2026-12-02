import { MatchDayResponse, MatchResponse, ParticipantResponse } from '../models/tournamentResponse';
import { isByeMatch } from './bye';
import { parseMatchDateTime } from './can-load-result';

/** Torneo público en desktop (>= 1024 px): datos derivados del torneo ya cargado. Sin endpoints nuevos ni datos inventados. */

const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

export type DayState = 'complete' | 'curso' | 'pending';

/** Partidos que se juegan de verdad (las fechas libres no cuentan). */
export function playableMatches(day: Pick<MatchDayResponse, 'matches'> | null | undefined): MatchResponse[] {
  return (day?.matches ?? []).filter(match => !isByeMatch(match));
}

export function dayState(day: Pick<MatchDayResponse, 'isFinished' | 'matches'>): DayState {
  if (day.isFinished) return 'complete';
  return playableMatches(day).some(match => match.isFinished) ? 'curso' : 'pending';
}

/** Fecha «actual»: la primera sin cerrar; si todas están cerradas, la última. -1 si no hay calendario. */
export function currentDayIndex(days: Pick<MatchDayResponse, 'isFinished' | 'matches'>[] | null | undefined): number {
  if (!days?.length) return -1;
  const open = days.findIndex(day => !day.isFinished);
  return open >= 0 ? open : days.length - 1;
}

export function matchProgress(days: Pick<MatchDayResponse, 'matches'>[] | null | undefined): { played: number; total: number } {
  let played = 0;
  let total = 0;
  for (const day of days ?? []) {
    const list = playableMatches(day);
    total += list.length;
    played += list.filter(match => match.isFinished).length;
  }
  return { played, total };
}

/** Avance de una fecha de 0 a 100 para la barra de progreso. */
export function dayPercent(day: Pick<MatchDayResponse, 'isFinished' | 'matches'>): number {
  if (day.isFinished) return 100;
  const list = playableMatches(day);
  return list.length ? Math.round(100 * list.filter(match => match.isFinished).length / list.length) : 0;
}

/** «1 de 2 jugados» / «2 partidos» según la fecha. */
export function dayCountLabel(day: Pick<MatchDayResponse, 'isFinished' | 'matches'>): string {
  const list = playableMatches(day);
  const played = list.filter(match => match.isFinished).length;
  if (day.isFinished || played === 0 || played === list.length) return list.length === 1 ? '1 partido' : list.length + ' partidos';
  return played + ' de ' + list.length + ' jugados';
}

export function initialsOf(name: string): string {
  return (name ?? '').trim().split(/\s+/).slice(0, 2).map(word => word[0] ?? '').join('').toUpperCase();
}

/** «Sáb 21/11 · 16:00». null si el partido no tiene horario interpretable. */
export function formatKickoff(dateTime: string | null | undefined): { date: string; time: string; label: string } | null {
  const kickoff = parseMatchDateTime(dateTime);
  if (!kickoff) return null;
  const art = new Date(kickoff.getTime() - 3 * 60 * 60 * 1000);
  const time = String(art.getUTCHours()).padStart(2, '0') + ':' + String(art.getUTCMinutes()).padStart(2, '0');
  const date = WEEKDAYS[art.getUTCDay()] + ' ' + art.getUTCDate() + '/' + (art.getUTCMonth() + 1);
  return { date, time, label: date + ' \u00b7 ' + time };
}

/** «Cancha 2» a partir de la descripción del partido (acepta «2» o «Cancha 2»). '' si no hay. */
export function venueOf(description: string | null | undefined): string {
  const text = String(description ?? '').trim();
  if (!text) return '';
  return /^cancha\b/i.test(text) ? text : 'Cancha ' + text;
}

/** Partidos de una fecha por horario (sin horario, al final de los que tienen; libres, al último). Devuelve una copia. */
export function sortedMatches(day: Pick<MatchDayResponse, 'matches'> | null | undefined): MatchResponse[] {
  const key = (match: MatchResponse): number => isByeMatch(match) ? Number.MAX_SAFE_INTEGER : (parseMatchDateTime(match.dateTime)?.getTime() ?? Number.MAX_SAFE_INTEGER - 1);
  return [...(day?.matches ?? [])].map((match, index) => ({ match, index })).sort((a, b) => (key(a.match) - key(b.match)) || (a.index - b.index)).map(entry => entry.match);
}

/** Diferencia de gol con signo: «+4», «0», «−3» (signo menos tipográfico). */
export function formatDiff(value: number): string {
  if (value > 0) return '+' + value;
  if (value < 0) return '\u2212' + Math.abs(value);
  return '0';
}

export interface StandingRow {
  position: number;
  id: number;
  name: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  diff: number;
  points: number;
}

/** Filas de la tabla en el orden que manda el backend (la posición es el lugar en la lista). */
export function standingRows(participants: ParticipantResponse[] | null | undefined): StandingRow[] {
  return (participants ?? []).map((team, index) => ({
    position: index + 1,
    id: team.idParticipant,
    name: team.name,
    played: team.statistics?.matchesPlayed ?? 0,
    wins: team.statistics?.wins ?? 0,
    draws: team.statistics?.draws ?? 0,
    losses: team.statistics?.losses ?? 0,
    goalsFor: team.statistics?.goalsFor ?? 0,
    goalsAgainst: team.statistics?.goalsAgainst ?? 0,
    diff: (team.statistics?.goalsFor ?? 0) - (team.statistics?.goalsAgainst ?? 0),
    points: team.statistics?.points ?? 0,
  }));
}

/** «Hasta la fecha N»: la última fecha de liga con algún partido jugado. null si todavía no se jugó nada. */
export function standingsUpTo(days: MatchDayResponse[] | null | undefined): number | null {
  let last: number | null = null;
  for (const day of days ?? []) {
    if (day.isPlayOff) continue;
    if (playableMatches(day).some(match => match.isFinished)) last = Math.max(last ?? 0, day.numberOfMatchDay + 1);
  }
  return last;
}

/** Código de torneo a partir de lo que pegó la persona: el código solo o el link completo. null si no se reconoce. */
export function extractTournamentCode(text: string | null | undefined): string | null {
  const match = String(text ?? '').trim().match(UUID);
  return match ? match[0].toLowerCase() : null;
}
