import { Component, Input, inject } from '@angular/core';
import { TournamentResponseFull } from '../../core/models/tournamentResponse';
import { AlertService } from '../../core/services/alert.service';
import { copyTournamentLink, tournamentPublicLink, whatsappShareUrl } from '../../core/utils/share-tournament';
import { roundLabel } from '../../core/utils/round-label';
import { currentDayIndex, dayPercent, dayState, matchProgress } from '../../core/utils/tournament-board';

/** D5 (desktop «Tablero»): cabecera marcador del torneo con progreso de fechas y acciones de compartir. */
@Component({
  selector: 'app-tournament-scoreband',
  standalone: true,
  template: `
    <header class="scoreband" aria-label="Resumen del torneo">
      <svg class="pitch" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1050 680" fill="none" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice"><g stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><rect x="24" y="24" width="1002" height="632"/><line x1="525" y1="24" x2="525" y2="656"/><circle cx="525" cy="340" r="91.5"/><circle cx="525" cy="340" r="4" fill="currentColor" stroke="none"/><path d="M24 138.4h165v403.2H24"/><path d="M24 248.4h55v183.2H24"/><path d="M1026 138.4H861v403.2h165"/><path d="M1026 248.4H971v183.2h55"/><circle cx="134" cy="340" r="4" fill="currentColor" stroke="none"/><circle cx="916" cy="340" r="4" fill="currentColor" stroke="none"/><path d="M189 273.2 A91.5 91.5 0 0 1 189 406.8"/><path d="M861 273.2 A91.5 91.5 0 0 0 861 406.8"/><path d="M24 44 A20 20 0 0 0 44 24"/><path d="M1006 24 A20 20 0 0 0 1026 44"/><path d="M1026 636 A20 20 0 0 0 1006 656"/><path d="M44 656 A20 20 0 0 0 24 636"/></g></svg>
      <div class="sb-id">
        <p class="sb-kicker">Torneo · {{ tournament.participants.length }} {{ tournament.participants.length === 1 ? 'equipo' : 'equipos' }}</p>
        <h2 class="sb-name" [attr.title]="tournament.name">{{ tournament.name }}</h2>
        <p class="sb-meta"><span>Código</span><span class="sb-code">{{ tournament.code }}</span><span aria-hidden="true">·</span><a [href]="publicLink" target="_blank" rel="noopener noreferrer">Link público</a></p>
      </div>
      @if (tournament.matchDays.length) {
        <div class="sb-prog">
          <div class="sb-prog-top">
            <span class="sb-fecha">@if (current && !current.isPlayOff) { Fecha <b>{{ current.numberOfMatchDay + 1 }}</b> de {{ leagueDays }} } @else { {{ currentLabel }} }</span>
            <span class="sb-count">{{ progress.played }} de {{ progress.total }} partidos jugados</span>
          </div>
          <div class="sb-bar" role="progressbar" aria-label="Partidos jugados del torneo" [attr.aria-valuenow]="progress.played" aria-valuemin="0" [attr.aria-valuemax]="progress.total">
            @for (day of tournament.matchDays; track day.idMatchDay; let i = $index) {
              <i class="seg" [class.on]="state(day) === 'complete'" [class.next]="i === currentIndex && state(day) !== 'complete'" [style.--fill]="percent(day) + '%'"></i>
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
    </header>
  `,
  styles: `
    :host { display: block; container-type: inline-size; }
    .scoreband { position: relative; overflow: hidden; display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: 'id actions' 'prog prog'; gap: 20px 24px; align-items: center; padding: 20px 24px; border-radius: 14px; background: var(--primary-color); color: var(--font-color-ligth); box-shadow: 0 6px 24px color-mix(in srgb, var(--ink) 10%, transparent); }
    .pitch { position: absolute; right: -60px; top: -40px; width: 640px; height: 230px; color: var(--font-color-ligth); opacity: .10; pointer-events: none; }
    .scoreband > :not(.pitch) { position: relative; z-index: 1; min-width: 0; }
    .sb-id { grid-area: id; }
    .sb-prog { grid-area: prog; }
    .sb-actions { grid-area: actions; }
    .sb-kicker { margin: 0 0 4px; font-family: 'Barlow Condensed', var(--font-type-primary); font-size: 13px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: color-mix(in srgb, var(--font-color-ligth) 72%, transparent); }
    .sb-name { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; margin: 0; overflow: hidden; overflow-wrap: anywhere; font-family: 'Barlow Condensed', var(--font-type-primary); font-size: 34px; font-weight: 800; line-height: 1; letter-spacing: .01em; text-transform: uppercase; color: var(--surface); }
    .sb-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 10px; margin: 10px 0 0; font-size: 14px; color: var(--font-color-ligth); }
    .sb-code { padding: 1px 8px; border: 1px solid color-mix(in srgb, var(--font-color-ligth) 35%, transparent); border-radius: 6px; background: color-mix(in srgb, var(--font-color-ligth) 14%, transparent); font-family: 'Barlow Condensed', var(--font-type-primary); font-size: 16px; font-weight: 800; letter-spacing: .08em; }
    .sb-meta a { color: var(--font-color-ligth); font-weight: 600; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 3px; }
    .sb-prog-top { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
    .sb-fecha { font-family: 'Barlow Condensed', var(--font-type-primary); font-size: 24px; font-weight: 800; letter-spacing: .04em; line-height: 1; text-transform: uppercase; white-space: nowrap; color: var(--surface); }
    .sb-fecha b { font-weight: 800; color: var(--terciary-color); }
    .sb-count { font-size: 13px; font-weight: 500; color: color-mix(in srgb, var(--font-color-ligth) 85%, transparent); white-space: nowrap; }
    .sb-bar { display: flex; gap: 4px; height: 10px; }
    .seg { position: relative; flex: 1 1 0; min-width: 4px; overflow: hidden; border-radius: 999px; background: color-mix(in srgb, var(--font-color-ligth) 20%, transparent); }
    .seg::after { content: ''; position: absolute; inset: 0 auto 0 0; width: var(--fill, 0%); background: var(--secondary-color); }
    .seg.on::after { width: 100%; }
    .seg.next { background: transparent; box-shadow: inset 0 0 0 2px var(--terciary-color); }
    .seg.next::after { inset: 2px auto 2px 2px; max-width: calc(100% - 4px); border-radius: 999px; }
    .sb-legend { display: flex; justify-content: space-between; gap: 8px; margin-top: 8px; font-family: 'Barlow Condensed', var(--font-type-primary); font-size: 12px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: color-mix(in srgb, var(--font-color-ligth) 70%, transparent); }
    .sb-legend span { flex: 1 1 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: center; }
    .sb-legend span:first-child:not(:last-child) { text-align: left; }
    .sb-legend span:last-child:not(:first-child) { text-align: right; }
    .sb-actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: flex-end; }
    .btn-light { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px; padding: 0 14px; border: 1.5px solid color-mix(in srgb, var(--font-color-ligth) 85%, transparent); border-radius: 10px; background: transparent; color: var(--font-color-ligth); font-family: 'Barlow Condensed', var(--font-type-primary); font-size: 13px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; text-decoration: none; cursor: pointer; white-space: nowrap; transition: background-color 120ms ease-out; }
    .btn-light svg { width: 16px; height: 16px; flex: 0 0 16px; }
    .btn-light:hover { background: color-mix(in srgb, var(--font-color-ligth) 14%, transparent); }
    .btn-light:focus-visible, .sb-meta a:focus-visible { outline: 3px solid var(--secondary-color); outline-offset: 3px; }
    @container (min-width: 900px) {
      .scoreband { grid-template-columns: minmax(0, 1fr) minmax(250px, 320px) auto; grid-template-areas: 'id prog actions'; gap: 28px; padding: 22px 28px; }
      .sb-name { font-size: 40px; }
    }
    @media (prefers-reduced-motion: reduce) { .btn-light { transition: none; } }
  `
})
export class TournamentScorebandComponent {
  @Input({ required: true }) tournament!: TournamentResponseFull;
  private readonly alerts = inject(AlertService);

  get publicLink(): string { return tournamentPublicLink(this.tournament.code); }
  get whatsappUrl(): string { return whatsappShareUrl(this.tournament.code, this.tournament.name); }
  get currentIndex(): number { return currentDayIndex(this.tournament.matchDays); }
  get current() { return this.tournament.matchDays[this.currentIndex]; }
  get currentLabel(): string { return this.current ? roundLabel(this.current) : ''; }
  get leagueDays(): number { return this.tournament.matchDays.filter(day => !day.isPlayOff).length; }
  get progress() { return matchProgress(this.tournament.matchDays); }
  state = dayState;
  percent = dayPercent;
  label = roundLabel;
  copy(): void { void copyTournamentLink(this.tournament.code, this.alerts); }
}