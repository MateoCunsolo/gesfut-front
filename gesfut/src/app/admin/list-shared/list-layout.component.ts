import { Component, ViewEncapsulation } from '@angular/core';

/**
 * Tanda 2a: envoltorio de Mis torneos / Mis equipos en desktop. Lleva los estilos compartidos
 * de la barra de herramientas y el tablero (sin encapsulado, todo bajo `app-list-layout`).
 */
@Component({
  selector: 'app-list-layout',
  standalone: true,
  template: '<ng-content />',
  styleUrl: './list-board.scss',
  encapsulation: ViewEncapsulation.None
})
export class ListLayoutComponent {}