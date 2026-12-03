import { activeLegalSection, legalSectionFromPath, LEGAL_CONTENT, LEGAL_SECTIONS, LEGAL_UPDATED } from './legal-sections';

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
  it('una sola fuente de clausulas: cubre las secciones del indice (menos Contacto) y la fecha es diciembre 2026', () => {
    expect(LEGAL_CONTENT.map(c => c.id)).toEqual(LEGAL_SECTIONS.filter(s => s.id !== 'contacto').map(s => s.id));
    expect(LEGAL_CONTENT.every(c => c.blocks.length > 0)).toBeTrue();
    expect(LEGAL_UPDATED).toBe('diciembre 2026');
  });
});
