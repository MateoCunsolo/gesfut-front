import { MatchDayResponse, MatchResponse, ParticipantResponse, TournamentResponseFull } from '../models/tournamentResponse';
import { isByeMatch } from './bye';
import { formatArtWallClock, parseMatchDateTime } from './can-load-result';

/** Tanda 3a (desktop «Tabla» y «Compartir»): datos derivados del torneo ya cargado. Sin endpoints nuevos ni datos inventados. */

const WEEKDAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

/** Partidos que se juegan de verdad (las fechas libres no cuentan). */
export function realMatches(day: Pick<MatchDayResponse, 'matches'> | null | undefined): MatchResponse[] {
  return (day?.matches ?? []).filter(match => !isByeMatch(match));
}

/** Fecha «actual»: la primera de liga sin cerrar; si todas están cerradas, la última. -1 si no hay calendario. */
export function bandCurrentIndex(days: Pick<MatchDayResponse, 'isFinished'>[] | null | undefined): number {
  if (!days?.length) return -1;
  const open = days.findIndex(day => !day.isFinished);
  return open >= 0 ? open : days.length - 1;
}

export function bandProgress(days: Pick<MatchDayResponse, 'matches'>[] | null | undefined): { played: number; total: number } {
  let played = 0;
  let total = 0;
  for (const day of days ?? []) {
    const list = realMatches(day);
    total += list.length;
    played += list.filter(match => match.isFinished).length;
  }
  return { played, total };
}

/** Avance de una fecha de 0 a 100 para su tramo de la barra. */
export function bandDayPercent(day: Pick<MatchDayResponse, 'isFinished' | 'matches'>): number {
  if (day.isFinished) return 100;
  const list = realMatches(day);
  return list.length ? Math.round(100 * list.filter(match => match.isFinished).length / list.length) : 0;
}

export type FormMark = 'G' | 'E' | 'P';

/** Racha: resultados de los últimos n partidos de liga ya jugados del equipo (el más viejo primero). */
export function recentForm(teamName: string, days: MatchDayResponse[] | null | undefined, n = 5): FormMark[] {
  const marks: FormMark[] = [];
  const ordered = [...(days ?? [])].filter(day => !day.isPlayOff).sort((a, b) => a.numberOfMatchDay - b.numberOfMatchDay);
  for (const day of ordered) {
    for (const match of realMatches(day)) {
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

/** Decimal con coma como en el resto de la app: 2,2 · 0,33. */
export function esDecimal(value: number, digits = 1): string {
  const rounded = Number(value.toFixed(digits));
  return String(rounded).replace('.', ',');
}

export function pluralize(count: number, one: string, many: string): string {
  return count + ' ' + (count === 1 ? one : many);
}

export interface TableSummary {
  goals: number;
  played: number;
  total: number;
  average: number;
  bestAttack: { team: string; goalsFor: number } | null;
  bestDiff: { team: string; goalsFor: number; goalsAgainst: number; label: string } | null;
  pendingNote: string;
  upToDay: number;
}

/** Resumen del torneo a partir de lo que ya viene del back (goles de la tabla y partidos del calendario). */
export function tableSummary(tournament: Pick<TournamentResponseFull, 'participants' | 'matchDays'>): TableSummary {
  const days = tournament.matchDays ?? [];
  const { played, total } = bandProgress(days);
  const goals = days.flatMap(day => realMatches(day)).filter(match => match.isFinished).reduce((sum, match) => sum + match.homeGoals + match.awayGoals, 0);
  const withGames = (tournament.participants ?? []).filter(team => team.statistics.matchesPlayed > 0);
  const attack = withGames.reduce<ParticipantResponse | null>((best, team) => !best || team.statistics.goalsFor > best.statistics.goalsFor ? team : best, null);
  const diff = withGames.reduce<ParticipantResponse | null>((best, team) => {
    const d = team.statistics.goalsFor - team.statistics.goalsAgainst;
    return !best || d > best.statistics.goalsFor - best.statistics.goalsAgainst ? team : best;
  }, null);
  const pending = days.flatMap(day => realMatches(day)).filter(match => !match.isFinished);
  const pendingNote = pending.length === 0 ? 'No quedan partidos pendientes' : pending.length === 1 ? 'Falta ' + pending[0].homeTeam + ' vs ' + pending[0].awayTeam : 'Faltan ' + pending.length + ' partidos por jugar';
  const current = bandCurrentIndex(days);
  return {
    goals,
    played,
    total,
    average: played ? goals / played : 0,
    bestAttack: attack ? { team: attack.name, goalsFor: attack.statistics.goalsFor } : null,
    bestDiff: diff ? { team: diff.name, goalsFor: diff.statistics.goalsFor, goalsAgainst: diff.statistics.goalsAgainst, label: goalDiffLabel(diff.statistics.goalsFor, diff.statistics.goalsAgainst) } : null,
    pendingNote,
    upToDay: current < 0 ? 0 : days[current].numberOfMatchDay + 1
  };
}

/** Valla menos vencida: menos goles en contra por partido (con al menos un partido jugado). */
export function bestDefense(participants: ParticipantResponse[] | null | undefined): { team: string; goalsAgainst: number; played: number; average: number } | null {
  let best: { team: string; goalsAgainst: number; played: number; average: number } | null = null;
  for (const team of participants ?? []) {
    const { goalsAgainst, matchesPlayed } = team.statistics;
    if (matchesPlayed <= 0) continue;
    const average = goalsAgainst / matchesPlayed;
    if (!best || average < best.average || (average === best.average && goalsAgainst < best.goalsAgainst)) best = { team: team.name, goalsAgainst, played: matchesPlayed, average };
  }
  return best;
}

/** «Sáb 21/11 · 16:00». null si el partido no tiene horario interpretable. */
export function kickoffLabel(dateTime: string | null | undefined): string | null {
  const kickoff = parseMatchDateTime(dateTime);
  const wall = formatArtWallClock(dateTime);
  if (!kickoff || !wall) return null;
  const art = new Date(kickoff.getTime() - 3 * 60 * 60 * 1000);
  return WEEKDAYS[art.getUTCDay()] + ' ' + art.getUTCDate() + '/' + (art.getUTCMonth() + 1) + ' \u00b7 ' + wall.time;
}

/** «Cancha 2» a partir de la descripción del partido (acepta «2» o «Cancha 2»). '' si no hay. */
export function venueLabel(description: string | null | undefined): string {
  const text = String(description ?? '').trim();
  if (!text) return '';
  return /^cancha\b/i.test(text) ? text : 'Cancha ' + text;
}

/** Línea de metadatos de un partido para la vista previa: «Finalizado · Sáb 21/11 · 16:00 · Cancha 1». */
export function matchMeta(match: Pick<MatchResponse, 'isFinished' | 'dateTime' | 'description'>): string {
  const parts = [match.isFinished ? 'Finalizado' : 'Programado'];
  const when = kickoffLabel(match.dateTime);
  parts.push(when ?? 'Sin horario');
  const venue = venueLabel(match.description);
  if (venue) parts.push(venue);
  return parts.join(' \u00b7 ');
}

/** Para la vista previa del link público: último partido jugado y próximo partido, sin fechas libres. */
export function previewMatches(days: MatchDayResponse[] | null | undefined): MatchResponse[] {
  const all = [...(days ?? [])].sort((a, b) => a.numberOfMatchDay - b.numberOfMatchDay).flatMap(day => realMatches(day));
  const lastPlayed = [...all].reverse().find(match => match.isFinished);
  const next = all.find(match => !match.isFinished);
  return [lastPlayed, next].filter((match): match is MatchResponse => !!match);
}
