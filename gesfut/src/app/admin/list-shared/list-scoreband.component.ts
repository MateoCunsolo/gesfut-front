import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export interface ScorebandStat {
  value: string;
  label: string;
  /** Acento inferior del número: ámbar (en armado), menta (en curso) o ninguno. */
  tone?: 'amber' | 'green' | '';
}

/** Tanda 2a: cabecera tipo marcador de Mis torneos / Mis equipos (solo desktop, ≥1024 px). */
@Component({
  selector: 'app-list-scoreband',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg class="pitch" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1050 680" fill="none" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice"><g stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><rect x="24" y="24" width="1002" height="632"/><line x1="525" y1="24" x2="525" y2="656"/><circle cx="525" cy="340" r="91.5"/><circle cx="525" cy="340" r="4" fill="currentColor" stroke="none"/><path d="M24 138.4h165v403.2H24"/><path d="M24 248.4h55v183.2H24"/><path d="M1026 138.4H861v403.2h165"/><path d="M1026 248.4H971v183.2h55"/><circle cx="134" cy="340" r="4" fill="currentColor" stroke="none"/><circle cx="916" cy="340" r="4" fill="currentColor" stroke="none"/><path d="M189 273.2 A91.5 91.5 0 0 1 189 406.8"/><path d="M861 273.2 A91.5 91.5 0 0 0 861 406.8"/><path d="M24 44 A20 20 0 0 0 44 24"/><path d="M1006 24 A20 20 0 0 0 1026 44"/><path d="M1026 636 A20 20 0 0 0 1006 656"/><path d="M44 656 A20 20 0 0 0 24 636"/></g></svg>
    <div class="sb-text">
      <p class="sb-kicker">{{ kicker() }}</p>
      <h2 class="sb-name">{{ title() }}</h2>
      <p class="sb-meta">{{ meta() }}</p>
    </div>
    <div class="sb-stats">
      @for (s of stats(); track s.label) {
        <div class="stat"><span class="num" [class.amber]="s.tone === 'amber'" [class.green]="s.tone === 'green'">{{ s.value }}</span><span class="lbl">{{ s.label }}</span></div>
      }
    </div>
  `,
  styles: [`
    :host{position:relative;display:flex;align-items:center;justify-content:space-between;gap:32px;flex:0 0 auto;min-height:128px;padding:22px 28px;overflow:hidden;border-radius:14px;background:var(--primary-color);color:var(--font-color-ligth);box-shadow:0 6px 24px oklch(.25 .025 154 / .10)}
    .pitch{position:absolute;right:-60px;top:-60px;width:680px;height:260px;opacity:.10;pointer-events:none}
    .sb-text,.sb-stats{position:relative;z-index:1}
    .sb-text{min-width:0}
    .sb-kicker{margin:0 0 4px;font-family:var(--font-display);font-weight:700;font-size:1.3rem;letter-spacing:.1em;text-transform:uppercase;color:color-mix(in srgb,var(--font-color-ligth) 78%,transparent)}
    .sb-name{margin:0;font-family:var(--font-display);font-weight:800;font-size:4.6rem;line-height:.95;letter-spacing:.01em;text-transform:uppercase;color:var(--surface);white-space:nowrap}
    .sb-meta{margin:10px 0 0;font-size:1.4rem;color:var(--font-color-ligth)}
    .sb-stats{display:flex;align-items:center;gap:28px}
    .stat{display:flex;align-items:center;gap:12px}
    .num{display:grid;place-items:center;min-width:58px;height:58px;padding:0 12px;border-radius:6px;background:var(--ink);color:var(--surface);font-family:var(--font-display);font-weight:800;font-size:4rem;line-height:1;font-variant-numeric:tabular-nums;box-shadow:inset 0 -3px 0 color-mix(in srgb,var(--surface) 6%,transparent)}
    .num.amber{box-shadow:inset 0 -3px 0 var(--terciary-color)}
    .num.green{box-shadow:inset 0 -3px 0 var(--secondary-color)}
    .lbl{font-family:var(--font-display);font-weight:700;font-size:1.4rem;letter-spacing:.07em;text-transform:uppercase;line-height:1.15;color:var(--font-color-ligth)}
    @media(max-width:1279px){:host{gap:20px;padding:20px 22px}.sb-name{font-size:3.8rem}.sb-stats{gap:16px}.stat{gap:8px}.num{min-width:50px;height:50px;font-size:3.4rem}.lbl{font-size:1.2rem}}
  `]
})
export class ListScorebandComponent {
  readonly kicker = input.required<string>();
  readonly title = input.required<string>();
  readonly meta = input<string>('');
  readonly stats = input.required<ScorebandStat[]>();
}