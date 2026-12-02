import { Component, ViewEncapsulation, input } from '@angular/core';

/** Tanda 2a: tarjeta-tablero (barra verde + filas) de Mis torneos / Mis equipos. Las filas se proyectan. */
@Component({
  selector: 'app-list-board',
  standalone: true,
  template: `<div class="board-bar"><span>{{ title() }}</span><span class="sub" role="status">{{ count() }}</span></div><ng-content />`,
  styleUrl: './list-rows.scss',
  encapsulation: ViewEncapsulation.None
})
export class ListBoardComponent {
  readonly title = input.required<string>();
  readonly count = input.required<string>();
}