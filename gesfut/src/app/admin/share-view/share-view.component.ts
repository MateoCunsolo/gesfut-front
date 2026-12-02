import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TournamentResponseFull } from '../../core/models/tournamentResponse';
import { AlertService } from '../../core/services/alert.service';
import { TournamentService } from '../../core/services/tournament/tournament.service';
import { copyPublicLink, whatsappMessage } from '../../core/utils/share-actions';
import { tournamentPublicLink, whatsappShareUrl } from '../../core/utils/share-tournament';
import { bandCurrentIndex, bandProgress, goalDiffLabel, matchMeta, pluralize, previewMatches } from '../../core/utils/tabla-insights';
import { INITIAL_TOURNAMENT } from '../../core/services/tournament/initial-tournament';
import { TournamentBandComponent } from '../tournament-band/tournament-band.component';
import { roundLabel } from '../../core/utils/round-label';

/**
 * Tanda 3a (desktop ≥ 1024 px, solo organizador): pantalla «Compartir» del torneo.
 * Link público real (copiar, WhatsApp, abrir) y una vista previa armada con los datos reales del torneo.
 */
@Component({
  selector: 'app-share-view',
  standalone: true,
  imports: [TournamentBandComponent],
  templateUrl: './share-view.component.html',
  styleUrls: ['./share-view.component.scss', './share-view.preview.scss']
})
export class ShareViewComponent {
  private readonly alerts = inject(AlertService);
  private readonly tournaments = inject(TournamentService);
  private readonly destroyRef = inject(DestroyRef);
  private resetTimer: ReturnType<typeof setTimeout> | null = null;

  readonly tournament = signal<TournamentResponseFull>(INITIAL_TOURNAMENT);
  readonly copied = signal(false);
  readonly pluralize = pluralize;
  readonly diff = goalDiffLabel;
  readonly meta = matchMeta;

  constructor() {
    this.tournaments.currentTournament.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(t => this.tournament.set(t));
    this.destroyRef.onDestroy(() => { if (this.resetTimer) clearTimeout(this.resetTimer); });
  }

  get code(): string { return this.tournament().code; }
  get link(): string { return this.code ? tournamentPublicLink(this.code) : ''; }
  /** «gesfut.site/LB01»: el link sin el protocolo, como se lee en la barra de direcciones. */
  get shortLink(): string { return this.link.replace(/^https?:\/\//, ''); }
  get host(): string { return this.link ? new URL(this.link).host : 'gesfut.site'; }
  get whatsappUrl(): string { return this.code ? whatsappShareUrl(this.code, this.tournament().name) : ''; }
  get message(): string { return this.code ? whatsappMessage(this.code, this.tournament().name) : ''; }
  get days() { return this.tournament().matchDays; }
  get current() { return this.days[bandCurrentIndex(this.days)]; }
  get leagueDays(): number { return this.days.filter(day => !day.isPlayOff).length; }
  get progress() { return bandProgress(this.days); }
  get currentIsLeague(): boolean { return !!this.current && !this.current.isPlayOff; }
  get currentNumber(): number { return (this.current?.numberOfMatchDay ?? 0) + 1; }
  get roundText(): string { return this.current ? roundLabel(this.current) : ''; }
  get matches() { return previewMatches(this.days); }
  get table() { return this.tournament().participants.slice(0, 5); }
  get daysLabel(): string { return pluralize(this.days.length, 'fecha', 'fechas'); }

  async copy(): Promise<void> {
    if (!(await copyPublicLink(this.code, this.alerts))) return;
    this.copied.set(true);
    if (this.resetTimer) clearTimeout(this.resetTimer);
    this.resetTimer = setTimeout(() => this.copied.set(false), 2500);
  }
}