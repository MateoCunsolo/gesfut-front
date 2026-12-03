import type { AlertService } from '../services/alert.service';

/** Link público del torneo: /<código> (vista de solo lectura, sin login). */
export function tournamentPublicLink(code: string, origin: string = window.location.origin): string {
  return new URL('/' + encodeURIComponent(code), origin).href;
}

/** Marca de «ya compartí este torneo en este navegador» (paso 4 de la guía). */
export function sharedTournamentKey(code: string): string {
  return 'gesfut.shared.' + String(code ?? '').trim();
}

export function wasTournamentShared(code: string | null | undefined, store: Pick<Storage, 'getItem'> | null = typeof localStorage !== 'undefined' ? localStorage : null): boolean {
  const c = String(code ?? '').trim();
  if (!c || !store) return false;
  return store.getItem(sharedTournamentKey(c)) === '1';
}

export function markTournamentShared(code: string | null | undefined, store: Pick<Storage, 'setItem'> | null = typeof localStorage !== 'undefined' ? localStorage : null): void {
  const c = String(code ?? '').trim();
  if (!c || !store) return;
  try { store.setItem(sharedTournamentKey(c), '1'); } catch { /* sin storage */ }
}

/** Muestra el link y lo copia. Sin código no arma un link vacío (antes llevaba a "/"). */
export async function shareTournament(code: string | null | undefined, alerts: AlertService): Promise<void> {
  if (!code) { alerts.errorAlert('Abrí un torneo para compartirlo.'); return; }
  const link = tournamentPublicLink(code);
  const result = await alerts.saherdLinkAlert('Compartir torneo', link);
  if (!result.isConfirmed) return;
  await copyText(link);
  markTournamentShared(code);
  alerts.successAlert('Link copiado');
}

async function copyText(text: string): Promise<void> {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
    document.execCommand('copy'); document.body.removeChild(t);
  }
}

/** D5 (desktop): copia el link público directo, sin el dialogo intermedio. Sin código no arma un link vacío. */
export async function copyTournamentLink(code: string | null | undefined, alerts: AlertService): Promise<void> {
  if (!code) { alerts.errorAlert('Abrí un torneo para compartirlo.'); return; }
  await copyText(tournamentPublicLink(code));
  markTournamentShared(code);
  alerts.successAlert('Link copiado');
}

/** Link wa.me con texto + link publico (sin codigo corto). */
export function whatsappShareUrl(code: string, name: string = '', origin: string = window.location.origin): string {
  const text = (name ? 'Seguí el torneo ' + name : 'Seguí el torneo') + ' en Gesfut: ' + tournamentPublicLink(code, origin);
  return 'https://wa.me/?text=' + encodeURIComponent(text);
}
