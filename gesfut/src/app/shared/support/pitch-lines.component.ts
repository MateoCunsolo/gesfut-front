import { Component } from '@angular/core';

/** Lineas de cancha decorativas (mismo trazado que el cascaron y el auth split). Solo desktop, aria-hidden. */
@Component({
  selector: 'app-pitch-lines',
  standalone: true,
  template: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1050 680" fill="none" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice"><g stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><rect x="24" y="24" width="1002" height="632"/><line x1="525" y1="24" x2="525" y2="656"/><circle cx="525" cy="340" r="91.5"/><circle cx="525" cy="340" r="4" fill="currentColor" stroke="none"/><path d="M24 138.4h165v403.2H24"/><path d="M24 248.4h55v183.2H24"/><path d="M1026 138.4H861v403.2h165"/><path d="M1026 248.4H971v183.2h55"/><circle cx="134" cy="340" r="4" fill="currentColor" stroke="none"/><circle cx="916" cy="340" r="4" fill="currentColor" stroke="none"/><path d="M189 273.2 A91.5 91.5 0 0 1 189 406.8"/><path d="M861 273.2 A91.5 91.5 0 0 0 861 406.8"/><path d="M24 44 A20 20 0 0 0 44 24"/><path d="M1006 24 A20 20 0 0 0 1026 44"/><path d="M1026 636 A20 20 0 0 0 1006 656"/><path d="M44 656 A20 20 0 0 0 24 636"/></g></svg>`,
  styles: `:host { display: block; pointer-events: none; } svg { display: block; width: 100%; height: 100%; }`
})
export class PitchLinesComponent {}
