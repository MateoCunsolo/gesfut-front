/** Iniciales para el monograma de un equipo o torneo: dos letras, sin contar «de», «del», «la», «el», «y». */
const SKIP = new Set(['de', 'del', 'la', 'el', 'y']);

export function initialsOf(name: string | null | undefined): string {
  const words = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return '';
  const useful = words.filter(w => !SKIP.has(w.toLowerCase()));
  const base = useful.length ? useful : words;
  const letters = base.length === 1
    ? Array.from(base[0]).filter(c => /[\p{L}\p{N}]/u.test(c)).slice(0, 2).join('')
    : base.slice(0, 2).map(w => Array.from(w).find(c => /[\p{L}\p{N}]/u.test(c)) ?? '').join('');
  return letters.toUpperCase();
}

/** Todos contra todos a una vuelta: con n par hay n-1 fechas, con n impar hay n (uno descansa cada fecha). */
export function roundRobinPlan(teams: number): { matches: number; rounds: number; bye: boolean } {
  const n = Math.max(0, Math.floor(teams));
  if (n < 2) return { matches: 0, rounds: 0, bye: false };
  return { matches: n * (n - 1) / 2, rounds: n % 2 === 0 ? n - 1 : n, bye: n % 2 === 1 };
}

export function roundRobinText(teams: number): string {
  const p = roundRobinPlan(teams);
  if (!p.matches) return '';
  const partidos = p.matches === 1 ? '1 partido' : p.matches + ' partidos';
  const fechas = p.rounds === 1 ? '1 fecha' : p.rounds + ' fechas';
  return 'Todos contra todos \u00b7 ' + partidos + ' en ' + fechas + (p.bye ? ' \u00b7 cada fecha uno queda libre' : '');
}