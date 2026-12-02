import { MatchDayResponse, MatchResponse } from '../models/tournamentResponse';
import { isByeMatch } from './bye';
import { parseMatchDateTime } from './can-load-result';

/** D5 (desktop «Tablero»): datos derivados del torneo ya cargado. Sin endpoints nuevos ni datos inventados. */

const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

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

/** Orden del timeline del Fixture: la actual, después las que vienen, después las completas (de la más nueva a la más vieja). */
export function timelineOrder(days: Pick<MatchDayResponse, 'isFinished' | 'matches'>[] | null | undefined): number[] {
  const current = currentDayIndex(days);
  if (current < 0 || !days) return [];
  const upcoming: number[] = [];
  const done: number[] = [];
  days.forEach((day, i) => { if (i === current) return; (day.isFinished ? done : upcoming).push(i); });
  return [current, ...upcoming, ...done.reverse()];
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

export type FormMark = 'G' | 'E' | 'P';

/** Racha: resultados de los últimos n partidos de liga ya jugados del equipo (más viejo primero). */
export function recentForm(teamName: string, days: MatchDayResponse[] | null | undefined, n = 5): FormMark[] {
  const marks: FormMark[] = [];
  const ordered = [...(days ?? [])].filter(day => !day.isPlayOff).sort((a, b) => a.numberOfMatchDay - b.numberOfMatchDay);
  for (const day of ordered) {
    for (const match of playableMatches(day)) {
      if (!match.isFinished) continue;
      const home = match.homeTeam === teamName;
      if (!home && match.awayTeam !== teamName) continue;
      const mine = home ? match.homeGoals : match.awayGoals;
      const theirs = home ? match.awayGoals : match.homeGoals;
      marks.push(mine > theirs ? 'G' : mine < theirs ? 'P' : 'E');
    }
  }
  return marks.slice(-n);
}

export function goalDiffLabel(goalsFor: number, goalsAgainst: number): string {
  const diff = goalsFor - goalsAgainst;
  return diff > 0 ? '+' + diff : diff < 0 ? '\u2212' + Math.abs(diff) : '0';
}

export function initialsOf(name: string): string {
  return (name ?? '').trim().split(/\s+/).slice(0, 2).map(word => word[0] ?? '').join('').toUpperCase();
}

interface KickoffParts { weekday: string; day: number; month: number; time: string; }

function kickoffParts(dateTime: string | null | undefined): KickoffParts | null {
  const kickoff = parseMatchDateTime(dateTime);
  if (!kickoff) return null;
  const art = new Date(kickoff.getTime() - 3 * 60 * 60 * 1000);
  const time = String(art.getUTCHours()).padStart(2, '0') + ':' + String(art.getUTCMinutes()).padStart(2, '0');
  return { weekday: WEEKDAYS[art.getUTCDay()], day: art.getUTCDate(), month: art.getUTCMonth() + 1, time };
}

/** «Sáb 21/11 · 16:00». null si el partido no tiene horario interpretable. */
export function formatKickoff(dateTime: string | null | undefined): { date: string; time: string; label: string } | null {
  const parts = kickoffParts(dateTime);
  if (!parts) return null;
  const date = parts.weekday + ' ' + parts.day + '/' + parts.month;
  return { date, time: parts.time, label: date + ' \u00b7 ' + parts.time };
}

/** Rango de días de una fecha: «Sáb 14/11», «Sáb 21 y dom 22/11» o «Sáb 28/11 y dom 1/12». '' si ningún partido tiene horario. */
export function formatDayRange(day: Pick<MatchDayResponse, 'matches'>): string {
  const seen = new Map<string, KickoffParts>();
  for (const match of playableMatches(day)) {
    const parts = kickoffParts(match.dateTime);
    if (parts) seen.set(parts.month + '-' + parts.day, parts);
  }
  const list = [...seen.values()].sort((a, b) => (a.month - b.month) || (a.day - b.day));
  if (!list.length) return '';
  const first = list[0];
  if (list.length === 1) return first.weekday + ' ' + first.day + '/' + first.month;
  const last = list[list.length - 1];
  const lower = last.weekday.toLowerCase();
  if (list.length === 2 && first.month === last.month) return first.weekday + ' ' + first.day + ' y ' + lower + ' ' + last.day + '/' + last.month;
  return first.weekday + ' ' + first.day + '/' + first.month + ' al ' + lower + ' ' + last.day + '/' + last.month;
}

/** «Cancha 2» a partir de la descripción del partido (acepta «2» o «Cancha 2»). '' si no hay. */
export function venueOf(description: string | null | undefined): string {
  const text = String(description ?? '').trim();
  if (!text) return '';
  return /^cancha\b/i.test(text) ? text : 'Cancha ' + text;
}

/** «1 partido por jugar» / «3 partidos por jugar» / «Todos los partidos jugados». */
export function pendingLabel(day: Pick<MatchDayResponse, 'matches'>): string {
  const pending = playableMatches(day).filter(match => !match.isFinished).length;
  return pending === 0 ? 'Todos los partidos jugados' : pending === 1 ? '1 partido por jugar' : pending + ' partidos por jugar';
}

/** Partidos de una fecha por horario (sin horario, al final de los que tienen; libres, al último). Devuelve una copia. */
export function sortedMatches(day: Pick<MatchDayResponse, 'matches'> | null | undefined): MatchResponse[] {
  const key = (match: MatchResponse): number => isByeMatch(match) ? Number.MAX_SAFE_INTEGER : (parseMatchDateTime(match.dateTime)?.getTime() ?? Number.MAX_SAFE_INTEGER - 1);
  return [...(day?.matches ?? [])].map((match, index) => ({ match, index })).sort((a, b) => (key(a.match) - key(b.match)) || (a.index - b.index)).map(entry => entry.match);
}

/** Acciones de la fila según el estado de la fecha (mismas reglas que el Fixture mobile). */
export function rowMode(day: Pick<MatchDayResponse, 'isFinished'>, match: MatchResponse, tournamentFinished: boolean, isAuth: boolean): 'none' | 'correct' | 'open' {
  if (!isAuth || isByeMatch(match)) return 'none';
  if (!day.isFinished) return 'open';
  return match.isFinished && !tournamentFinished ? 'correct' : 'none';
}