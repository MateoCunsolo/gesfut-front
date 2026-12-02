import { activeLegalSection, legalSectionFromPath } from './legal-sections';

describe('legal-sections', () => {
  it('/privacidad abre en privacidad, el resto en terminos', () => {
    expect(legalSectionFromPath('privacidad')).toBe('privacidad');
    expect(legalSectionFromPath('terminos')).toBe('terminos');
    expect(legalSectionFromPath(undefined)).toBe('terminos');
  });

  it('elige la ultima seccion cuyo borde ya paso la linea de lectura', () => {
    const tops = (a: number[]) => (['terminos', 'privacidad', 'cuenta', 'datos', 'contacto'] as const).map((id, i) => ({ id, top: a[i] }));
    expect(activeLegalSection(tops([20, 400, 700, 900, 1100]), false)).toBe('terminos');
    expect(activeLegalSection(tops([-300, 100, 400, 700, 900]), false)).toBe('privacidad');
    expect(activeLegalSection(tops([-900, -600, -300, 50, 300]), false)).toBe('datos');
  });

  it('al final de la pagina marca la ultima', () => {
    const tops = [{ id: 'terminos' as const, top: -500 }, { id: 'contacto' as const, top: 600 }];
    expect(activeLegalSection(tops, true)).toBe('contacto');
    expect(activeLegalSection(tops, false)).toBe('terminos');
  });
});