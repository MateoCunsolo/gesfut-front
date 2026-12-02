export interface AnswerSegment { t: string; b: boolean; }

/** Parte «texto **negrita** texto» en segmentos para pintar sin innerHTML. */
export function answerSegments(answer: string): AnswerSegment[] {
  return (answer ?? '').split('**').map((t, i) => ({ t, b: i % 2 === 1 })).filter(s => s.t.length > 0);
}

/** Minusculas y sin tildes, para buscar «cancha» o «calendário» igual. */
export function normalizeText(value: string): string {
  return (value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/** Deja las preguntas cuya pregunta o respuesta contiene todas las palabras buscadas. Sin texto devuelve todas. */
export function filterFaqs<T extends { question: string; answer: string }>(faqs: T[], query: string): T[] {
  const words = normalizeText(query).split(/\s+/).filter(Boolean);
  if (!words.length) return faqs;
  return faqs.filter(f => {
    const hay = normalizeText(f.question + ' ' + f.answer.split('**').join(''));
    return words.every(w => hay.includes(w));
  });
}