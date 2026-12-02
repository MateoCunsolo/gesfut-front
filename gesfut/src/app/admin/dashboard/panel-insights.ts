import { MatchResponse, ParticipantResponse, TournamentResponseFull } from '../../core/models/tournamentResponse';
import { TournamentResponseShort } from '../../core/models/tournamentResponseShort';

export interface TournamentChip {
  chip: string;
  line: string;
  kind: 'armado' | 'curso' | 'final' | 'archivo';
}

/** El último retomado, si sigue en la lista; si no, el que está en armado o el activo. */
export function featuredTournament(list: TournamentResponseShort[], lastCode: string): TournamentResponseShort | null {
  if (!list.length) return null;
  const code = String(lastCode ?? '').trim();
  if (code) {
    const last = list.find(t => t.code === code);
    if (last) return last;
  }
  const pending = list.find(t => !t.haveParticipants && t.isActive !== false && !t.isFinished);
  if (pending) return pending;
  const live = list.find(t => t.haveParticipants && !t.isFinished && t.isActive !== false);
  return live ?? list[0];
}

export function tournamentChip(t: TournamentResponseShort): TournamentChip {
  if (t.isActive === false) return { chip: 'Archivado', line: 'Este torneo está archivado.', kind: 'archivo' };
  if (t.isFinished) return { chip: 'Finalizado', line: 'El torneo ya terminó.', kind: 'final' };
  if (!t.haveParticipants) return { chip: 'En armado', line: 'Falta generar el calendario.', kind: 'armado' };
  return { chip: 'En curso', line: 'El calendario ya está generado.', kind: 'curso' };
}

export function tournamentsCardLine(t: TournamentResponseShort | null, count: number): string {
  if (!count) return 'Todavía no creaste un torneo';
  if (!t) return count === 1 ? '1 torneo cargado' : count + ' torneos cargados';
  if (!t.haveParticipants && t.isActive !== false && !t.isFinished) {
    return t.name + ' · falta generar el calendario';
  }
  const chip = tournamentChip(t);
  return t.name + ' · ' + chip.chip.toLowerCase();
}

export function equiposCardLine(count: number): string {
  if (!count) return 'Todavía no cargaste equipos';
  return count === 1 ? '1 equipo cargado' : count + ' equipos cargados';
}

/** Próximo partido real: el primer encuentro no terminado y que no sea fecha libre. */
export function nextOpenMatch(full: TournamentResponseFull | null | undefined): MatchResponse | null {
  if (!full) return null;
  const days = [...(full.matchDays ?? [])].sort((a, b) => a.numberOfMatchDay - b.numberOfMatchDay);
  for (const day of days) {
    for (const match of day.matches ?? []) {
      if (!match.isFinished && !match.isBye) return match;
    }
  }
  return null;
}

/** Respeta el orden que trae el back; si no hay participantes, lista vacía (sin filas inventadas). */
export function standingsFromFull(full: TournamentResponseFull | null | undefined): ParticipantResponse[] {
  return (full?.participants ?? []).filter(p => (p.name ?? '').toUpperCase() !== 'FREE');
}
