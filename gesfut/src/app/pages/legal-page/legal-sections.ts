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
/** Fecha de la ultima actualizacion de los textos legales (mobile y desktop la leen de aca). */
export const LEGAL_UPDATED = 'diciembre 2026';

/** Un bloque de texto: parrafo, lista o parrafo con mail (el mail se interpola en el template para que el @ no se lea como bloque). */
export type LegalBlock =
  | { kind: 'p'; text: string }
  | { kind: 'ul'; items: readonly string[] }
  | { kind: 'mail'; before: string; after: string };

export interface LegalContentSection { id: Exclude<LegalSectionId, 'contacto'>; title: string; blocks: readonly LegalBlock[] }

/** Unica fuente de las clausulas: la leen la vista desktop (>= 1024 px) y la mobile. «Contacto» va aparte (tarjeta propia en cada vista). */
export const LEGAL_CONTENT: readonly LegalContentSection[] = [
  {
    id: 'terminos',
    title: 'Términos de uso',
    blocks: [
      { kind: 'p', text: 'Gesfut es un proyecto en desarrollo y por ahora es gratis. Al usarlo aceptás que:' },
      { kind: 'ul', items: [
        'La app se ofrece “tal cual está”, sin garantías. Puede tener errores, cortes o perder datos, así que guardá por tu lado lo que te importe.',
        'Gesfut no se hace responsable por daños, pérdidas ni problemas que surjan del uso de la app, de los torneos, de los partidos ni de lo que pase entre los usuarios.',
        'Podemos cambiar, pausar o cerrar la app (o cualquier función) en cualquier momento y sin aviso.',
        'Estos términos pueden cambiar. Si seguís usando la app, aceptás la versión vigente.',
        'Todos los derechos sobre Gesfut, su marca y su contenido están reservados.',
      ] },
    ],
  },
  {
    id: 'privacidad',
    title: 'Política de privacidad',
    blocks: [
      { kind: 'p', text: 'Guardamos solo lo necesario para que la app funcione:' },
      { kind: 'ul', items: [
        'El nombre y el correo de tu cuenta de organizador.',
        'Los datos del torneo que cargás: equipos, jugadores, partidos, resultados y horarios.',
      ] },
      { kind: 'mail', before: 'No los vendemos ni los compartimos. Si querés que los borremos, escribinos a ', after: ' y lo hacemos.' },
    ],
  },
  {
    id: 'cuenta',
    title: 'Uso de la cuenta',
    blocks: [
      { kind: 'ul', items: [
        'No se permite usar Gesfut para nada ilegal, ofensivo ni para molestar a otros. Podemos dar de baja cuentas que lo hagan.',
        'Cada persona es responsable de su cuenta y de elegir una contraseña segura.',
        'Si olvidás tu contraseña, podés recuperar el acceso con el correo de la cuenta.',
      ] },
    ],
  },
  {
    id: 'datos',
    title: 'Datos de torneos y equipos',
    blocks: [
      { kind: 'ul', items: [
        'Cada organizador es responsable de su torneo, de los datos que carga y de tener permiso de los jugadores para cargarlos.',
        'Los equipos y jugadores pueden ver fixture, tabla y resultados con el link público del torneo, sin necesidad de una cuenta.',
      ] },
    ],
  },
];
