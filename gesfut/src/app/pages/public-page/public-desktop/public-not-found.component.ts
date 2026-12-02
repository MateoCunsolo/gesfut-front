import { Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { extractTournamentCode } from '../../../core/utils/public-board';
import { PublicFooterComponent, PublicHeaderComponent } from './public-chrome.component';

/** Torneo no encontrado (desktop >= 1024): el código del link no existe. Se puede probar otro código o volver al inicio. */
@Component({
  selector: 'app-public-not-found',
  standalone: true,
  imports: [FormsModule, RouterLink, PublicHeaderComponent, PublicFooterComponent],
  templateUrl: './public-not-found.component.html',
  styleUrls: ['./public-board.scss', './public-not-found.component.scss']
})
export class PublicNotFoundComponent {
  /** Código que se intentó abrir (lo que vino en la URL). */
  @Input() code = '';
  @Output() retry = new EventEmitter<void>();
  private readonly router = inject(Router);
  readonly host = typeof window !== 'undefined' ? window.location.host : 'gesfut.site';
  value = '';
  error = '';

  submit(): void {
    const code = extractTournamentCode(this.value);
    if (!code) { this.error = 'Pegá el código o el link completo que te compartieron.'; return; }
    this.error = '';
    if (code === this.code.toLowerCase()) { this.retry.emit(); return; }
    void this.router.navigate(['/', code]);
  }
}
