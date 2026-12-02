import { answerSegments, filterFaqs, normalizeText } from './faq-search';

describe('faq-search', () => {
  const faqs = [
    { question: '¿Es posible modificar el horario de los partidos?', answer: 'Sí. En **Fixture** está **Programar horarios**.' },
    { question: '¿Cómo puedo compartir un torneo?', answer: 'Tocá «Compartir torneo».' },
  ];

  it('normaliza tildes y mayusculas', () => {
    expect(normalizeText('  ¿Cómo CALENDARIO? ')).toBe('¿como calendario?');
  });

  it('sin texto devuelve todas', () => {
    expect(filterFaqs(faqs, '').length).toBe(2);
    expect(filterFaqs(faqs, '   ').length).toBe(2);
  });

  it('busca en pregunta y respuesta sin importar tildes', () => {
    expect(filterFaqs(faqs, 'compartir').map(f => f.question)).toEqual(['¿Cómo puedo compartir un torneo?']);
    expect(filterFaqs(faqs, 'programar horarios').length).toBe(1);
    expect(filterFaqs(faqs, 'si fixture').length).toBe(1);
    expect(filterFaqs(faqs, 'inexistente').length).toBe(0);
  });

  it('separa la negrita en segmentos', () => {
    expect(answerSegments('Sí. En **Fixture** (o desde **Inicio**) listo')).toEqual([
      { t: 'Sí. En ', b: false }, { t: 'Fixture', b: true }, { t: ' (o desde ', b: false }, { t: 'Inicio', b: true }, { t: ') listo', b: false },
    ]);
  });
});