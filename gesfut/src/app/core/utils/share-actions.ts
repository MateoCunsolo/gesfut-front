import { AlertService } from '../services/alert.service';
import { markTournamentShared, tournamentPublicLink, whatsappShareUrl } from './share-tournament';

/** Tanda 3a (desktop «Compartir»): acciones directas sobre el link público, sin el diálogo intermedio. */

async function copyText(text: string): Promise<void> {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
    document.execCommand('copy'); document.body.removeChild(t);
  }
}

/** Copia el link público y marca «compartido» (paso 4 de la guía), igual que el diálogo de siempre. Sin código no arma un link vacío. */
export async function copyPublicLink(code: string | null | undefined, alerts: AlertService): Promise<boolean> {
  if (!code) { alerts.errorAlert('Abrí un torneo para compartirlo.'); return false; }
  await copyText(tournamentPublicLink(code));
  markTournamentShared(code);
  alerts.successAlert('Link copiado');
  return true;
}

/** Mismo texto que arma el link de WhatsApp, para mostrarlo tal cual lo van a recibir. */
export function whatsappMessage(code: string, name: string, origin: string = window.location.origin): string {
  return (name ? 'Seguí el torneo ' + name : 'Seguí el torneo') + ' en Gesfut: ' + tournamentPublicLink(code, origin);
}

export { tournamentPublicLink, whatsappShareUrl };