import { Component, ElementRef, EventEmitter, HostListener, Input, Output, ViewChild, signal } from '@angular/core';
import { MatchResponse } from '../../core/models/tournamentResponse';
import { isByeMatch, restingTeam } from '../../core/utils/bye';
import { penaltiesLabel } from '../../core/utils/penalties';
import { formatKickoff, initialsOf, venueOf } from '../../core/utils/tournament-board';

/** Que acciones muestra la fila: ninguna (publico o torneo cerrado), solo corregir (fecha cerrada) o las de una fecha abierta. */
export type MatchRowMode = 'none' | 'correct' | 'open';

/** D5 (desktop «Tablero»): fila de partido tipo marcador, compartida por Inicio y Fixture. */
@Component({
  selector: 'app-match-row',
  standalone: true,
  template: `
    <div class="mrow" [class.pending]="!match.isFinished && !isBye" [class.compact]="compact" [class.bye]="isBye">
      <div class="cell-chip">
        <span class="chip" [class.chip-final]="match.isFinished" [class.chip-prog]="!match.isFinished && !isBye" [class.chip-bye]="isBye">{{ isBye ? 'Fecha libre' : match.isFinished ? 'Finalizado' : 'Programado' }}</span>
        @if (match.isFinished && !isBye && hasDetail) {
          <button type="button" class="detail-toggle" [attr.aria-expanded]="detailOpen()" [attr.aria-label]="'Detalle del partido ' + match.homeTeam + ' contra ' + match.awayTeam" (click)="detailOpen.set(!detailOpen())">Detalle <i class="fa-solid fa-chevron-down" aria-hidden="true"></i></button>
        }
      </div>
      @if (isBye) {
        <p class="bye-line"><strong>{{ resting }}</strong> descansa en esta fecha</p>
      } @else {
        <div class="team t-home" [class.win]="homeWins" [class.lose]="awayWins"><span class="tname" [attr.title]="match.homeTeam">{{ match.homeTeam }}</span><span class="initials" aria-hidden="true">{{ initials(match.homeTeam) }}</span></div>
        <div class="sbox" [class.empty]="!match.isFinished" [attr.aria-label]="match.isFinished ? match.homeGoals + ' a ' + match.awayGoals : 'Partido pendiente'" role="img">
          @if (match.isFinished) { {{ match.homeGoals }}<span class="dash">–</span>{{ match.awayGoals }} } @else { <span class="dash">–</span> }
        </div>
        <div class="team t-away" [class.win]="awayWins" [class.lose]="homeWins"><span class="initials" aria-hidden="true">{{ initials(match.awayTeam) }}</span><span class="tname" [attr.title]="match.awayTeam">{{ match.awayTeam }}</span></div>
        <div class="when">
          @if (kickoff) { <b>{{ kickoff.label }}</b> } @else if (match.dateTime) { <b>{{ match.dateTime }}</b> } @else if (!match.isFinished) { <span class="no-time" role="note" title="Se puede cargar el resultado sin horario">Sin horario</span> }
          @if (venue) { <span>{{ venue }}</span> }
          @if (match.tiebreakWinnerId) { <span class="def">{{ penalties || 'Definido por desempate' }}</span> }
        </div>
        <div class="act">
          @if (mode === 'open') {
            @if (match.isFinished) {
              <button type="button" class="btn btn-ghost" [attr.aria-label]="'Corregir resultado de ' + match.homeTeam + ' contra ' + match.awayTeam" (click)="result.emit()">Corregir resultado</button>
            } @else if (match.canLoadResult !== false) {
              <button type="button" class="btn btn-primary" [attr.aria-label]="'Cargar resultado de ' + match.homeTeam + ' contra ' + match.awayTeam" (click)="result.emit()">Cargar resultado</button>
            } @else {
              <span class="note" role="note" title="El resultado se carga desde la hora del partido">Se carga desde la hora</span>
            }
            @if (allowSchedule) {
              <details class="more" #more>
                <summary [attr.aria-label]="'Más opciones de ' + match.homeTeam + ' contra ' + match.awayTeam"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></summary>
                <div class="more-menu">
                  <button type="button" [attr.aria-label]="'Horario de ' + match.homeTeam + ' contra ' + match.awayTeam" (click)="pick(1)"><i class="fa-regular fa-clock" aria-hidden="true"></i> Horario</button>
                  <button type="button" [attr.aria-label]="'Cancha de ' + match.homeTeam + ' contra ' + match.awayTeam" (click)="pick(2)"><i class="fa-solid fa-location-dot" aria-hidden="true"></i> Cancha</button>
                </div>
              </details>
            }
          } @else if (mode === 'correct') {
            <button type="button" class="btn btn-ghost" [attr.aria-label]="'Corregir resultado de ' + match.homeTeam + ' contra ' + match.awayTeam" (click)="result.emit()">Corregir resultado</button>
          }
        </div>
      }
      @if (note) { <p class="row-note">{{ note }}</p> }
      @if (detailOpen() && !isBye) {
        <div class="detail">
          @for (event of match.events; track event.id) {
            <p class="event"><span class="sym" aria-hidden="true">{{ symbol(event.type) }}</span><span><strong>{{ event.playerName }}</strong> <small>{{ event.teamName }}</small></span><span class="qty">{{ event.quantity }}</span></p>
          }
          @if (match.mvpPlayer) { <p class="mvp">Jugador destacado: {{ match.mvpPlayer }}</p> }
        </div>
      }
    </div>
  `,
  styleUrls: ['./match-row.component.scss', './match-row.actions.scss']
})
export class MatchRowComponent {
  @Input({ required: true }) match!: MatchResponse;
  @Input() mode: MatchRowMode = 'none';
  @Input() compact = false;
  /** Muestra el menú «Más» con Horario y Cancha (Fixture). En Inicio no hay edición por partido. */
  @Input() allowSchedule = false;
  /** Línea extra bajo el partido (p. ej. a quién enfrenta el ganador en playoffs). */
  @Input() note = '';
  @Output() result = new EventEmitter<void>();
  @Output() schedule = new EventEmitter<1 | 2>();
  @ViewChild('more') private more?: ElementRef<HTMLDetailsElement>;
  protected readonly detailOpen = signal(false);

  get isBye(): boolean { return isByeMatch(this.match); }
  get resting(): string { return restingTeam(this.match) ?? 'Ningún equipo'; }
  get kickoff() { return formatKickoff(this.match.dateTime); }
  get venue(): string { return venueOf(this.match.description); }
  get penalties(): string | null { return penaltiesLabel(this.match); }
  get homeWins(): boolean { return this.match.isFinished && this.match.homeGoals > this.match.awayGoals; }
  get awayWins(): boolean { return this.match.isFinished && this.match.awayGoals > this.match.homeGoals; }
  get hasDetail(): boolean { return (this.match.events?.length ?? 0) > 0 || !!this.match.mvpPlayer; }
  initials = initialsOf;
  symbol(type: string): string { return ({ GOAL: '⚽', YELLOW_CARD: '🟨', RED_CARD: '🟥', MVP: '★' } as Record<string, string>)[type] || '•'; }

  pick(option: 1 | 2): void {
    if (this.more) this.more.nativeElement.open = false;
    this.schedule.emit(option);
  }

  @HostListener('document:click', ['$event']) onDocClick(event: Event): void {
    const details = this.more?.nativeElement;
    if (details?.open && !details.contains(event.target as Node)) details.open = false;
  }
}