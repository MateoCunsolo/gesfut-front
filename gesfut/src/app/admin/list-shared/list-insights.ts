import { ParticipantShortResponse } from '../../core/models/participantShortResponse';
import { TournamentResponseFull } from '../../core/models/tournamentResponse';
import { TournamentResponseShort } from '../../core/models/tournamentResponseShort';
import { tournamentChip, TournamentChip, standingsFromFull } from '../dashboard/panel-insights';

/** Tanda 2a (desktop): datos derivados de lo que ya traen los servicios. Nada se inventa. */

export type SegmentState = 'on' | 'cur' | 'next' | 'off';

export interface DayProgress {
  total: number;
  done: number;
  /** Número de la fecha que se está jugando (la primera sin terminar); null si ya se jugaron todas. */
  current: number | null;
  segments: SegmentState[];
}

const MAX_SEGMENTS = 12;

/** Iniciales para el círculo de la fila: primera letra de la primera y de la última palabra, sin escudos inventados. */
export function initialsOf(name: string | null | undefined): string {
  const words = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '·';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

/** Progreso de fechas a partir del fixture real; null si todavía no hay fechas. */
export function dayProgress(full: TournamentResponseFull | null | undefined): DayProgress | null {
  const days = [...(full?.matchDays ?? [])].sort((a, b) => a.numberOfMatchDay - b.numberOfMatchDay);
  if (!days.length) return null;
  const firstOpen = days.findIndex(d => !d.isFinished);
  const done = days.filter(d => d.isFinished).length;
  const state = (i: number): SegmentState => (days[i].isFinished ? 'on' : i === firstOpen ? 'cur' : 'next');
  let segments: SegmentState[];
  if (days.length <= MAX_SEGMENTS) {
    segments = days.map((_, i) => state(i));
  } else {
    segments = [];
    for (let b = 0; b < MAX_SEGMENTS; b++) {
      const from = Math.floor((b * days.length) / MAX_SEGMENTS);
      const to = Math.max(from + 1, Math.floor(((b + 1) * days.length) / MAX_SEGMENTS));
      const slice = days.slice(from, to);
      const hasCur = firstOpen >= from && firstOpen < to;
      segments.push(slice.every(d => d.isFinished) ? 'on' : hasCur ? 'cur' : 'next');
    }
  }
  return { total: days.length, done, current: firstOpen >= 0 ? days[firstOpen].numberOfMatchDay : null, segments };
}

/** Nombre del campeón solo si el torneo terminó (o se jugó la final de playoffs). */
export function championName(full: TournamentResponseFull | null | undefined): string {
  if (!full?.participants) return '';
  if (!full.isFinished && !full.championOfPlayoffsId) return '';
  const id = full.championOfPlayoffsId || full.championOfLeagueId;
  if (!id) return '';
  return full.participants.find(p => p.idParticipant === id)?.name ?? '';
}

function teamsText(full: TournamentResponseFull | null | undefined): string {
  const n = standingsFromFull(full).length;
  if (!n) return '';
  return n === 1 ? '1 equipo' : n + ' equipos';
}

/** Línea de ayuda de la fila de Mis torneos. Sin fixture cargado queda el texto genérico del estado. */
export function tournamentRowLine(t: TournamentResponseShort, full?: TournamentResponseFull | null): string {
  const chip: TournamentChip = tournamentChip(t);
  const teams = teamsText(full);
  if (chip.kind === 'armado' || chip.kind === 'archivo') return chip.line;
  if (chip.kind === 'final') {
    const champ = championName(full);
    return [champ ? 'Campeón: ' + champ : 'Torneo terminado', teams].filter(Boolean).join(' · ');
  }
  const p = dayProgress(full);
  if (!p) return chip.line;
  const head = p.current != null ? 'Fecha ' + p.current + ' de ' + p.total : p.done + ' de ' + p.total + ' fechas jugadas';
  return [head, teams].filter(Boolean).join(' · ');
}

/** Segmentos de la barra de la fila: punteada si no hay calendario, completa si terminó. */
export function tournamentRowSegments(t: TournamentResponseShort, full?: TournamentResponseFull | null): SegmentState[] {
  const kind = tournamentChip(t).kind;
  if (kind === 'armado' || kind === 'archivo') return ['off', 'off', 'off'];
  const p = dayProgress(full);
  if (!p) return kind === 'final' ? ['on', 'on', 'on'] : ['off', 'off', 'off'];
  return kind === 'final' ? p.segments.map(() => 'on') : p.segments;
}

export function tournamentRowAria(t: TournamentResponseShort, full?: TournamentResponseFull | null): string {
  const kind = tournamentChip(t).kind;
  if (kind === 'armado') return 'Sin calendario';
  const p = dayProgress(full);
  if (!p) return kind === 'final' ? 'Torneo terminado' : 'Calendario generado';
  return p.done + ' de ' + p.total + ' fechas jugadas';
}

export interface TournamentCounts { armado: number; curso: number; final: number; active: number; }

/** Cuenta solo torneos activos (los archivados no entran en el marcador). */
export function tournamentCounts(list: TournamentResponseShort[]): TournamentCounts {
  const out: TournamentCounts = { armado: 0, curso: 0, final: 0, active: 0 };
  for (const t of list) {
    if (t.isActive === false) continue;
    out.active++;
    const kind = tournamentChip(t).kind;
    if (kind === 'armado') out.armado++;
    else if (kind === 'curso') out.curso++;
    else if (kind === 'final') out.final++;
  }
  return out;
}

export function pluralize(n: number, one: string, many: string): string {
  return n + ' ' + (n === 1 ? one : many);
}

/** «Liga del Barrio · Copa Primavera»: usa el nombre del listado de torneos si existe (respeta mayúsculas). */
export function teamTournamentsLine(parts: ParticipantShortResponse[] | null | undefined, nameByCode: Record<string, string> = {}): string {
  if (!parts || !parts.length) return 'Todavía sin torneos';
  return parts.map(p => nameByCode[p.codeTournament] || p.nameTournament).join(' · ');
}

/** Cantidad de torneos distintos entre todos los equipos. */
export function distinctTournaments(all: Record<number, ParticipantShortResponse[]>): number {
  const set = new Set<string>();
  for (const parts of Object.values(all)) for (const p of parts ?? []) set.add(p.codeTournament);
  return set.size;
}