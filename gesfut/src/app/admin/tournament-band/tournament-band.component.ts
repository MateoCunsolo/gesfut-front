import { Component, Input, inject } from '@angular/core';
import { TournamentResponseFull } from '../../core/models/tournamentResponse';
import { AlertService } from '../../core/services/alert.service';
import { copyPublicLink } from '../../core/utils/share-actions';
import { tournamentPublicLink, whatsappShareUrl } from '../../core/utils/share-tournament';
import { roundLabel } from '../../core/utils/round-label';
import { bandCurrentIndex, bandDayPercent, bandProgress, pluralize } from '../../core/utils/tabla-insights';

/**
 * Tanda 3a (desktop): cabecera marcador del torneo para Tabla y Compartir.
 * «full»: progreso de fechas + Copiar link / WhatsApp. «slim»: nombre, estado y fecha actual.
 */
@Component({
  selector: 'app-tournament-band',
  standalone: true,
  template: `
    <header class="band" [class.slim]="variant === 'slim'" [attr.aria-label]="'Resumen de ' + tournament.name">
      <svg class="pitch" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1050 680" fill="none" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice"><g stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><rect x="24" y="24" width="1002" height="632"/><line x1="525" y1="24" x2="525" y2="656"/><circle cx="525" cy="340" r="91.5"/><circle cx="525" cy="340" r="4" fill="currentColor" stroke="none"/><path d="M24 138.4h165v403.2H24"/><path d="M24 248.4h55v183.2H24"/><path d="M1026 138.4H861v403.2h165"/><path d="M1026 248.4H971v183.2h55"/><circle cx="134" cy="340" r="4" fill="currentColor" stroke="none"/><circle cx="916" cy="340" r="4" fill="currentColor" stroke="none"/><path d="M189 273.2 A91.5 91.5 0 0 1 189 406.8"/><path d="M861 273.2 A91.5 91.5 0 0 0 861 406.8"/><path d="M24 44 A20 20 0 0 0 44 24"/><path d="M1006 24 A20 20 0 0 0 1026 44"/><path d="M1026 636 A20 20 0 0 0 1006 656"/><path d="M44 656 A20 20 0 0 0 24 636"/></g></svg>
      @if (variant === 'slim') {
        <div class="slim-id">
          <h2 class="sb-name" [attr.title]="tournament.name">{{ tournament.name }}</h2>
          <span class="sb-code">{{ tournament.code }}</span>
          <span class="chip" [class.chip-curso]="chip.kind === 'curso'">{{ chip.label }}</span>
        </div>
        <span class="sb-fecha">@if (inLeague) { Fecha <b>{{ currentNumber }}</b> de {{ leagueDays }} } @else { {{ roundText }} }</span>
      } @else {
        <div class="sb-id">
          <p class="sb-kicker">Torneo · {{ teamsLabel }}</p>
          <h2 class="sb-name" [attr.title]="tournament.name">{{ tournament.name }}</h2>
          <p class="sb-meta"><span>Código</span><span class="sb-code">{{ tournament.code }}</span><span aria-hidden="true">·</span><a [href]="publicLink" target="_blank" rel="noopener noreferrer">Link público</a></p>
        </div>
        @if (tournament.matchDays.length) {
          <div class="sb-prog">
            <div class="sb-prog-top">
              <span class="sb-fecha">@if (inLeague) { Fecha <b>{{ currentNumber }}</b> de {{ leagueDays }} } @else { {{ roundText }} }</span>
              <span class="sb-count">{{ progress.played }} de {{ progress.total }} partidos jugados</span>
            </div>
            <div class="sb-bar" role="progressbar" aria-label="Partidos jugados del torneo" [attr.aria-valuenow]="progress.played" aria-valuemin="0" [attr.aria-valuemax]="progress.total">
              @for (day of tournament.matchDays; track day.idMatchDay; let i = $index) {
                <i class="seg" [class.on]="day.isFinished" [class.next]="i === currentIndex && !day.isFinished" [style.--fill]="percent(day) + '%'"></i>
              }
            </div>
            <div class="sb-legend" aria-hidden="true">
              @if (tournament.matchDays.length <= 8) { @for (day of tournament.matchDays; track day.idMatchDay) { <span>{{ label(day) }}</span> } }
              @else { <span>{{ label(tournament.matchDays[0]) }}</span><span>{{ label(tournament.matchDays[tournament.matchDays.length - 1]) }}</span> }
            </div>
          </div>
        }
        <div class="sb-actions">
          <button type="button" class="btn-light" (click)="copy()"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg> Copiar link</button>
          <a class="btn-light" [href]="whatsappUrl" target="_blank" rel="noopener noreferrer"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z"/></svg> WhatsApp</a>
        </div>
      }
    </header>
  `,
  styles: `
    :host { display: block; container-type: inline-size; }
    .band { position: relative; overflow: hidden; display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: 'id actions' 'prog prog'; gap: 20px 24px; align-items: center; padding: 20px 24px; border-radius: var(--radius); background: var(--primary-color); color: var(--font-color-ligth); box-shadow: 0 6px 24px color-mix(in srgb, var(--ink) 10%, transparent); }
    .pitch { position: absolute; right: -60px; top: -40px; width: 640px; height: 230px; color: var(--font-color-ligth); opacity: .10; pointer-events: none; }
    .band > :not(.pitch) { position: relative; z-index: 1; min-width: 0; }
    .sb-id { grid-area: id; }
    .sb-prog { grid-area: prog; }
    .sb-actions { grid-area: actions; display: flex; flex-wrap: wrap; gap: 10px; }
    .sb-kicker { margin: 0 0 4px; font-family: var(--font-display); font-size: 13px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: color-mix(in srgb, var(--font-color-ligth) 72%, transparent); }
    .sb-name { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; margin: 0; overflow: hidden; overflow-wrap: anywhere; font-family: var(--font-display); font-size: 34px; font-weight: 800; line-height: 1; letter-spacing: .01em; text-transform: uppercase; color: var(--surface); }
    .sb-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 10px; margin: 10px 0 0; font-size: 14px; color: var(--font-color-ligth); }
    .sb-code { padding: 1px 8px; border: 1px solid color-mix(in srgb, var(--font-color-ligth) 35%, transparent); border-radius: 6px; background: color-mix(in srgb, var(--font-color-ligth) 14%, transparent); font-family: var(--font-display); font-size: 16px; font-weight: 800; letter-spacing: .08em; color: var(--font-color-ligth); }
    .sb-meta a { color: var(--font-color-ligth); font-weight: 600; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 3px; }
    .sb-prog-top { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
    .sb-fecha { font-family: var(--font-display); font-size: 24px; font-weight: 800; letter-spacing: .04em; line-height: 1; text-transform: uppercase; white-space: nowrap; color: var(--surface); }
    .sb-fecha b { font-weight: 800; color: var(--terciary-color); }
    .sb-count { font-size: 13px; font-weight: 500; color: color-mix(in srgb, var(--font-color-ligth) 85%, transparent); white-space: nowrap; }
    .sb-bar { display: flex; gap: 4px; height: 10px; }
    .seg { position: relative; flex: 1 1 0; min-width: 4px; overflow: hidden; border-radius: 999px; background: color-mix(in srgb, var(--font-color-ligth) 20%, transparent); }
    .seg::before { content: ''; position: absolute; inset: 0 auto 0 0; width: var(--fill, 0%); background: var(--secondary-color); }
    .seg.on::before { width: 100%; }
    .seg.next { overflow: visible; box-shadow: inset 0 0 0 2px var(--terciary-color); }
    .seg.next::before { border-radius: 999px; }
    .sb-legend { display: flex; justify-content: space-between; gap: 8px; margin-top: 8px; font-family: var(--font-display); font-size: 12px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: color-mix(in srgb, var(--font-color-ligth) 70%, transparent); }
    .sb-legend span { flex: 1 1 0; text-align: center; }
    .sb-legend span:first-child { text-align: left; }
    .sb-legend span:last-child { text-align: right; }
    .btn-light { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 40px; padding: 0 16px; border: 1.5px solid color-mix(in srgb, var(--font-color-ligth) 85%, transparent); border-radius: 10px; background: transparent; color: var(--font-color-ligth); font-family: var(--font-display); font-size: 14px; font-weight: 700; letter-spacing: .06em; text-decoration: none; text-transform: uppercase; white-space: nowrap; cursor: pointer; transition: background-color 120ms ease-out; }
    .btn-light svg { flex: 0 0 16px; }
    .btn-light:hover { background: color-mix(in srgb, var(--font-color-ligth) 14%, transparent); }
    .btn-light:focus-visible, .sb-meta a:focus-visible { outline: 3px solid var(--secondary-color); outline-offset: 3px; }
    .band.slim { display: flex; align-items: center; gap: 18px; min-height: 92px; padding: 0 28px; }
    .slim-id { display: flex; align-items: center; flex-wrap: wrap; flex: 1 1 auto; gap: 8px 14px; padding: 12px 0; }
    .slim .sb-name { font-size: 40px; display: block; white-space: nowrap; text-overflow: ellipsis; max-width: 100%; }
    .chip { display: inline-flex; align-items: center; gap: 6px; min-height: 24px; padding: 2px 10px; border-radius: 999px; background: var(--primary-soft); color: var(--primary-color); font-family: var(--font-display); font-size: 12px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; white-space: nowrap; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--primary-color) 22%, transparent); }
    .chip-curso::before { content: ''; width: 6px; height: 6px; border-radius: 50%; background: var(--secondary-color); }
    @container (min-width: 900px) {
      .band:not(.slim) { grid-template-columns: minmax(0, 1fr) minmax(250px, 320px) auto; grid-template-areas: 'id prog actions'; gap: 28px; padding: 22px 28px; }
      .sb-name { font-size: 40px; }
    }
    @container (max-width: 640px) {
      .band.slim { flex-wrap: wrap; padding: 12px 20px; }
      .slim .sb-name { font-size: 30px; }
    }
    @media (prefers-reduced-motion: reduce) { .btn-light { transition: none; } }
  `
})
export class TournamentBandComponent {
  @Input({ required: true }) tournament!: TournamentResponseFull;
  @Input() variant: 'full' | 'slim' = 'full';
  private readonly alerts = inject(AlertService);

  get publicLink(): string { return tournamentPublicLink(this.tournament.code); }
  get whatsappUrl(): string { return whatsappShareUrl(this.tournament.code, this.tournament.name); }
  get teamsLabel(): string { return pluralize(this.tournament.participants.length, 'equipo', 'equipos'); }
  get currentIndex(): number { return bandCurrentIndex(this.tournament.matchDays); }
  get leagueDays(): number { return this.tournament.matchDays.filter(day => !day.isPlayOff).length; }
  get progress() { return bandProgress(this.tournament.matchDays); }
  get chip(): { label: string; kind: 'armado' | 'curso' | 'final' | 'archivo' } {
    const t = this.tournament;
    if (t.isActive === false) return { label: 'Archivado', kind: 'archivo' };
    if (t.isFinished) return { label: 'Finalizado', kind: 'final' };
    if (!t.haveParticipants && !t.matchDays.length) return { label: 'En armado', kind: 'armado' };
    return { label: 'En curso', kind: 'curso' };
  }
  /** Playoffs: nombre de la ronda actual en lugar de «Fecha n de m». */
  get roundText(): string {
    const day = this.tournament.matchDays[this.currentIndex];
    return day ? roundLabel(day) : '';
  }
  get inLeague(): boolean { const day = this.tournament.matchDays[this.currentIndex]; return !!day && !day.isPlayOff; }
  get currentNumber(): number { return (this.tournament.matchDays[this.currentIndex]?.numberOfMatchDay ?? 0) + 1; }
  percent = bandDayPercent;
  label = roundLabel;
  copy(): void { void copyPublicLink(this.tournament.code, this.alerts); }
}