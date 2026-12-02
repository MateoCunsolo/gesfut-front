import { Component, ElementRef, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { desktopAuthLayout } from '../../shared/auth-shell/auth-shell.component';
import { PitchLinesComponent } from '../../shared/support/pitch-lines.component';
import { answerSegments, filterFaqs } from './faq-search';

interface Faq { id: string; question: string; answer: string; open: boolean; }

const SHARE_QUESTION = '¿Cómo puedo compartir un torneo?';

@Component({
  selector: 'app-faq',
  standalone: true,
  imports: [RouterLink, PitchLinesComponent],
  templateUrl: './faq.component.html',
  styleUrls: ['../../shared/support/support-desktop.scss', './faq.component.scss']
})
export class FaqComponent {
  private route = inject(Router);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly desktop = desktopAuthLayout();

  query = '';
  readonly segments = answerSegments;

  /** Las respuestas marcan en negrita lo que va entre ** **. */
  faqs: Faq[] = [
    {
      question: '¿Cómo puedo crear un torneo en GESFUT?',
      answer: 'Desde **Panel** o **Torneos** tocá **Crear torneo** y elegí un nombre que los equipos puedan reconocer. Después cargá al menos 2 equipos, generá el calendario y compartí el link con los equipos.',
    },
    {
      question: '¿Es posible modificar el horario de los partidos?',
      answer: 'Sí. En **Fixture** (o desde **Inicio**), arriba a la derecha de la fecha está **Programar horarios**. Ahí cargás el día, la hora y la cancha de cada partido. Si todavía no tiene horario, se ve como **Sin horario**.',
    },
    {
      question: '¿Cómo se generan los enfrentamientos de un torneo?',
      answer: 'Al generar el calendario, GESFUT arma los cruces de todas las fechas (todos contra todos). Si elegís fecha de inicio, duración de cada partido y días entre fechas, también asigna el día y la hora de cada partido; la cancha la cargás vos en cada partido. Con cantidad impar de equipos, en cada fecha uno queda libre. Al terminar la fase regular podés generar playoffs o tocar «Finalizar torneo» para cerrarlo con la tabla actual.',
    },
    {
      question: '¿Cómo cargo o corrijo un resultado?',
      answer: 'En **Fixture**, tocá **Cargar resultado** en el partido, poné los goles y guardá. Si el partido ya tiene resultado, el botón dice **Corregir resultado** y lo podés cambiar mientras el torneo no esté finalizado. Si el partido todavía no empezó, el resultado se habilita desde la hora del partido.',
    },
    {
      question: SHARE_QUESTION,
      answer: 'Dentro del torneo, tocá «Compartir torneo» (al lado del nombre, o en tu menú de usuario). Se copia un link público con el código del torneo: quien lo abra ve calendario, tabla y resultados sin necesidad de cuenta y sin poder modificar nada.',
    },
    {
      question: '¿Cómo puede un jugador visualizar los resultados de los partidos?',
      answer: 'Un jugador puede acceder a la sección de resultados a través del link que le envíe el administrador para ver la información del torneo completo.',
    },
    {
      question: '¿Puedo asignar premios a los jugadores?',
      answer: 'Sí, podés asignar un MVP por partido y un MVP por jornada.',
    },
    {
      question: '¿Cómo se calculan las tablas de posiciones?',
      answer: 'Las tablas de posiciones se generan automáticamente a partir de los resultados registrados de los partidos. Si dos equipos tienen los mismos puntos, se ordenan por diferencia de goles.',
    },
    {
      question: '¿Qué navegadores son compatibles con GESFUT?',
      answer: 'GESFUT es compatible con Chrome y Edge.',
    }
  ].map((f, i) => ({ ...f, id: 'faq-' + i, open: false }));

  constructor() {
    // En desktop las dos primeras llegan abiertas (como en el mockup); en mobile todas cerradas, igual que antes.
    if (this.desktop()) this.faqs.slice(0, 2).forEach(f => (f.open = true));
  }

  get visible(): Faq[] { return filterFaqs(this.faqs, this.query); }

  onSearch(value: string) { this.query = value; }

  toggleFaq(faq: any) {
    faq.open = !faq.open;
  }

  /** Atajo «Cómo compartir un torneo»: abre esa pregunta y la deja a la vista. */
  openShare() {
    this.query = '';
    const faq = this.faqs.find(f => f.question === SHARE_QUESTION);
    if (!faq) return;
    faq.open = true;
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>('#' + faq.id)?.scrollIntoView?.({ block: 'center', behavior: 'smooth' }));
  }

  toAdminDashboard() {
    this.route.navigateByUrl('/admin');
  }

}