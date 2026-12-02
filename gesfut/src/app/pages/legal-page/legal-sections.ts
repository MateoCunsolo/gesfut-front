export const LEGAL_SECTIONS = [
  { id: 'terminos', label: 'Términos de uso' },
  { id: 'privacidad', label: 'Política de privacidad' },
  { id: 'cuenta', label: 'Uso de la cuenta' },
  { id: 'datos', label: 'Datos de torneos y equipos' },
  { id: 'contacto', label: 'Contacto' },
] as const;

export type LegalSectionId = (typeof LEGAL_SECTIONS)[number]['id'];

/** /privacidad abre en su seccion; cualquier otra ruta, en «Términos de uso». */
export function legalSectionFromPath(path: string | null | undefined): LegalSectionId {
  return path === 'privacidad' ? 'privacidad' : 'terminos';
}

/** Seccion activa del indice: la ultima cuyo borde superior ya paso la linea de lectura; al final de la pagina, la ultima. */
export function activeLegalSection(tops: { id: LegalSectionId; top: number }[], atEnd: boolean, line = 160): LegalSectionId {
  if (atEnd && tops.length) return tops[tops.length - 1].id;
  let current: LegalSectionId = tops[0]?.id ?? 'terminos';
  for (const t of tops) if (t.top <= line) current = t.id;
  return current;
}