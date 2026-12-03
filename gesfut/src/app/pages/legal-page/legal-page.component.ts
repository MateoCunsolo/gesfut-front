import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, HostListener, afterNextRender, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { desktopAuthLayout } from '../../shared/auth-shell/auth-shell.component';
import { PitchLinesComponent } from '../../shared/support/pitch-lines.component';
import { activeLegalSection, legalSectionFromPath, LEGAL_CONTENT, LEGAL_SECTIONS, LEGAL_UPDATED, LegalSectionId } from './legal-sections';

/** Paginas publicas /terminos y /privacidad. Terminos beta aprobados. Desde 1024 px: hero con indice lateral (Tanda 4). */
@Component({
  selector: 'app-legal-page',
  imports: [RouterLink, NgTemplateOutlet, PitchLinesComponent],
  templateUrl: './legal-page.component.html',
  styleUrl: './legal-page.component.scss',
})
export class LegalPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly title: string = this.route.snapshot.data['title'] ?? '';
  /** El @ del mail se interpola: en el template Angular lo lee como bloque. */
  readonly contactEmail = 'contacto@gesfut.site';
  readonly desktop = desktopAuthLayout();
  readonly sections = LEGAL_SECTIONS;
  /** Mismas clausulas y misma fecha en desktop y mobile. */
  readonly content = LEGAL_CONTENT;
  readonly updated = LEGAL_UPDATED;
  readonly year = new Date().getFullYear();
  readonly active = signal<LegalSectionId>(legalSectionFromPath(this.route.snapshot.routeConfig?.path));
  /** Con sesion abierta el boton de la cabecera lleva al panel en vez de al ingreso. */
  readonly loggedIn = typeof sessionStorage !== 'undefined' && !!sessionStorage.getItem('token');

  constructor() {
    // /privacidad abre la misma pagina, ya posicionada en su seccion.
    afterNextRender(() => {
      if (this.active() !== 'terminos') setTimeout(() => this.scrollTo(this.active(), false));
    });
  }

  /** Tras un clic del indice (o la carga en /privacidad) el scroll no pisa la seccion elegida mientras dura el desplazamiento. */
  private lockUntil = 0;

  scrollTo(id: LegalSectionId, smooth = true): void {
    this.active.set(id);
    this.lockUntil = Date.now() + 900;
    const el = this.host.nativeElement.querySelector<HTMLElement>('#' + id);
    el?.scrollIntoView?.({ block: 'start', behavior: smooth ? 'smooth' : 'auto' });
  }

  @HostListener('window:scroll') onScroll(): void {
    if (!this.desktop() || Date.now() < this.lockUntil) return;
    const tops = LEGAL_SECTIONS.map(s => ({ id: s.id, top: this.host.nativeElement.querySelector<HTMLElement>('#' + s.id)?.getBoundingClientRect().top ?? Infinity }));
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    this.active.set(activeLegalSection(tops, atEnd));
  }
}