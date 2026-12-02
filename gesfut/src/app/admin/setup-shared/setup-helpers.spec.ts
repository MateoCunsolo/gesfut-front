import { initialsOf, roundRobinPlan, roundRobinText } from './setup-helpers';

describe('setup-helpers', () => {
  it('arma iniciales sin contar conectores', () => {
    expect(initialsOf('Los Pibes')).toBe('LP');
    expect(initialsOf('Uni\u00f3n del Sur')).toBe('US');
    expect(initialsOf('LIGA DEL BARRIO')).toBe('LB');
    expect(initialsOf('Boca')).toBe('BO');
    expect(initialsOf('   ')).toBe('');
    expect(initialsOf(null)).toBe('');
  });

  it('calcula partidos y fechas de todos contra todos', () => {
    expect(roundRobinPlan(1)).toEqual({ matches: 0, rounds: 0, bye: false });
    expect(roundRobinPlan(2)).toEqual({ matches: 1, rounds: 1, bye: false });
    expect(roundRobinPlan(3)).toEqual({ matches: 3, rounds: 3, bye: true });
    expect(roundRobinPlan(4)).toEqual({ matches: 6, rounds: 3, bye: false });
    expect(roundRobinPlan(5)).toEqual({ matches: 10, rounds: 5, bye: true });
  });

  it('redacta el resumen', () => {
    expect(roundRobinText(0)).toBe('');
    expect(roundRobinText(2)).toBe('Todos contra todos \u00b7 1 partido en 1 fecha');
    expect(roundRobinText(4)).toBe('Todos contra todos \u00b7 6 partidos en 3 fechas');
    expect(roundRobinText(3)).toContain('cada fecha uno queda libre');
  });
});