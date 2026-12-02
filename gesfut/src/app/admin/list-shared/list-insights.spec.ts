import { ParticipantShortResponse } from '../../core/models/participantShortResponse';
import { TournamentResponseFull } from '../../core/models/tournamentResponse';
import { TournamentResponseShort } from '../../core/models/tournamentResponseShort';
import { dayProgress, distinctTournaments, initialsOf, tournamentCounts, tournamentRowLine, tournamentRowSegments, teamTournamentsLine } from './list-insights';

const short = (o: Partial<TournamentResponseShort>): TournamentResponseShort =>
  ({ code: 'AB01', name: 'Copa', startDate: '', isFinished: false, isActive: true, haveParticipants: true, ...o });

const day = (n: number, isFinished: boolean) => ({ idMatchDay: n, numberOfMatchDay: n, isFinished, mvpPlayer: '', isPlayOff: false, matches: [] });

const full = (o: Partial<TournamentResponseFull>): TournamentResponseFull => ({
  name: 'Copa', code: 'AB01', startDate: '', manager: '', isFinished: false, haveParticipants: true,
  participants: [
    { idParticipant: 1, idTeam: 1, name: 'LOS PIBES', isActive: true, playerParticipants: [], statistics: { points: 0, matchesPlayed: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 } },
    { idParticipant: 2, idTeam: 2, name: 'FREE', isActive: true, playerParticipants: [], statistics: { points: 0, matchesPlayed: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 } },
    { idParticipant: 3, idTeam: 3, name: 'UNIÓN', isActive: true, playerParticipants: [], statistics: { points: 0, matchesPlayed: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0 } }
  ],
  matchDays: [day(1, true), day(2, false), day(3, false)],
  ...o
});

describe('list-insights (Tanda 2a)', () => {
  it('iniciales de una y varias palabras', () => {
    expect(initialsOf('Liga del Barrio')).toBe('LB');
    expect(initialsOf('Unión del Sur')).toBe('US');
    expect(initialsOf('premier')).toBe('PR');
    expect(initialsOf('')).toBe('·');
  });

  it('progreso: fecha actual y segmentos', () => {
    const p = dayProgress(full({}))!;
    expect(p.total).toBe(3);
    expect(p.done).toBe(1);
    expect(p.current).toBe(2);
    expect(p.segments).toEqual(['on', 'cur', 'next']);
    expect(dayProgress(full({ matchDays: [] }))).toBeNull();
  });

  it('progreso: más de 12 fechas se agrupa en 12 segmentos', () => {
    const days = Array.from({ length: 24 }, (_, i) => day(i + 1, i < 6));
    expect(dayProgress(full({ matchDays: days }))!.segments.length).toBe(12);
  });

  it('línea de la fila según estado', () => {
    expect(tournamentRowLine(short({ haveParticipants: false }))).toBe('Falta generar el calendario.');
    expect(tournamentRowLine(short({}), full({}))).toBe('Fecha 2 de 3 · 2 equipos');
    expect(tournamentRowLine(short({ isFinished: true }), full({ isFinished: true, championOfLeagueId: 1 }))).toBe('Campeón: LOS PIBES · 2 equipos');
    expect(tournamentRowLine(short({ isActive: false }))).toBe('Este torneo está archivado.');
  });

  it('segmentos: en armado va punteado y finalizado completo', () => {
    expect(tournamentRowSegments(short({ haveParticipants: false }))).toEqual(['off', 'off', 'off']);
    expect(tournamentRowSegments(short({ isFinished: true }), full({ isFinished: true }))).toEqual(['on', 'on', 'on']);
  });

  it('marcador: solo cuenta torneos activos', () => {
    const c = tournamentCounts([short({ haveParticipants: false }), short({}), short({ isFinished: true }), short({ isActive: false })]);
    expect(c).toEqual({ armado: 1, curso: 1, final: 1, active: 3 });
  });

  it('equipos: línea de torneos y torneos distintos', () => {
    const a: ParticipantShortResponse[] = [{ nameTournament: 'LIGA', codeTournament: 'L1', idParticipant: 1, isActive: true }];
    const b: ParticipantShortResponse[] = [{ nameTournament: 'LIGA', codeTournament: 'L1', idParticipant: 2, isActive: true }, { nameTournament: 'COPA', codeTournament: 'C1', idParticipant: 3, isActive: true }];
    expect(teamTournamentsLine([])).toBe('Todavía sin torneos');
    expect(teamTournamentsLine(b, { L1: 'Liga' })).toBe('Liga · COPA');
    expect(distinctTournaments({ 1: a, 2: b })).toBe(2);
  });
});