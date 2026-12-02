import { Component } from '@angular/core';

/**
 * Cabecera tipo marcador de Crear torneo y Preparar calendario.
 * Solo se ve desde 1024 px: en mobile cada vista conserva su encabezado de siempre.
 * El contenido (texto a la izquierda, progreso o ayuda a la derecha) se proyecta desde la vista.
 */
@Component({
  selector: 'app-setup-scoreband',
  standalone: true,
  template: `
    <div class="band">
      <svg class="pitch" viewBox="0 0 1050 680" fill="none" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice"><g stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><rect x="24" y="24" width="1002" height="632"/><line x1="525" y1="24" x2="525" y2="656"/><circle cx="525" cy="340" r="91.5"/><circle cx="525" cy="340" r="4" fill="currentColor" stroke="none"/><path d="M24 138.4h165v403.2H24"/><path d="M24 248.4h55v183.2H24"/><path d="M1026 138.4H861v403.2h165"/><path d="M1026 248.4H971v183.2h55"/><path d="M189 273.2A91.5 91.5 0 0 1 189 406.8"/><path d="M861 273.2A91.5 91.5 0 0 0 861 406.8"/></g></svg>
      <ng-content />
    </div>
  `,
  styles: [`
    :host { display: none; }
    @media (min-width: 1024px) {
      :host { display: block; }
      .band { position: relative; isolation: isolate; overflow: hidden; display: flex; align-items: center; justify-content: space-between; gap: 32px; min-height: 128px; padding: 22px 28px; background: var(--primary-color); color: var(--font-color-ligth); border-radius: 14px; box-shadow: 0 6px 24px oklch(.25 .025 154 / .10); }
      .pitch { position: absolute; z-index: -1; right: -60px; top: -60px; width: 680px; height: 260px; opacity: .10; pointer-events: none; }
      /* Texto proyectado desde cada vista */
      :host ::ng-deep .band-kicker { margin: 0 0 4px; font-family: var(--font-display); font-weight: 700; font-size: 1.3rem; letter-spacing: .1em; text-transform: uppercase; color: color-mix(in srgb, var(--font-color-ligth) 78%, transparent); }
      :host ::ng-deep .band-title { margin: 0; font-family: var(--font-display); font-weight: 800; font-size: 3.6rem; line-height: 1; letter-spacing: .005em; color: var(--surface); max-width: 47rem; text-wrap: balance; }
      :host ::ng-deep .band-title.upper { font-size: 4rem; text-transform: uppercase; letter-spacing: .01em; max-width: none; overflow-wrap: anywhere; }
      :host ::ng-deep .band-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin: 10px 0 0; font-size: 1.4rem; color: var(--font-color-ligth); }
      :host ::ng-deep .band-code { padding: 1px 8px; border: 1px solid color-mix(in srgb, var(--font-color-ligth) 35%, transparent); border-radius: 6px; background: color-mix(in srgb, var(--font-color-ligth) 14%, transparent); font-family: var(--font-display); font-weight: 800; font-size: 1.6rem; letter-spacing: .08em; }
      :host ::ng-deep .band-help { margin: 0; max-width: 30rem; font-size: 1.5rem; line-height: 1.4; color: var(--font-color-ligth); }
      :host ::ng-deep .chip-onband { display: inline-flex; align-items: center; gap: 6px; height: 24px; padding: 0 8px; border-radius: 999px; background: var(--surface); color: var(--ink); font-family: var(--font-display); font-weight: 700; font-size: 1.2rem; letter-spacing: .04em; text-transform: uppercase; white-space: nowrap; }
      :host ::ng-deep .chip-onband::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--terciary-color); }
    }
  `]
})
export class SetupScorebandComponent {}