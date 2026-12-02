import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, tap, throwError } from 'rxjs';
import { PwaService } from '../services/pwa.service';
import { environment } from '../../../enviroments/environment';

/** Pedidos que no deben encender ni apagar el banner de conexion (p. ej. GET /auth/google/config). */
export const SKIP_CONNECTION_BANNER = new HttpContextToken<boolean>(() => false);

/** Recorrido 22/10: un 503 con mensaje propio del backend (p. ej. no se pudo enviar el correo) no es "servidor caído". */
function hasAppError(error: HttpErrorResponse): boolean {
  const body = error.error;
  if (body && typeof body === 'object' && typeof body.error === 'string') return true;
  return typeof body === 'string' && body.includes('"error"');
}

export const pwaConnectionInterceptor: HttpInterceptorFn = (request, next) => {
  const pwa = inject(PwaService);
  const apiBase = new URL(environment.apiUrl, 'http://localhost').href.replace(/\/$/, '');
  const requestUrl = new URL(request.url, 'http://localhost').href;
  if (requestUrl !== apiBase && !requestUrl.startsWith(apiBase + '/')) return next(request);
  if (request.context.get(SKIP_CONNECTION_BANNER)) return next(request);
  if (!pwa.online()) {
    return throwError(() => new HttpErrorResponse({ status: 0, statusText: 'Sin conexión', error: {
      error: ['GET', 'HEAD', 'OPTIONS'].includes(request.method)
        ? 'No hay conexión para consultar los datos actuales. Volvé a conectarte e intentá nuevamente.'
        : 'Sin conexión. Tus cambios no se guardaron. Volvé a conectarte e intentá nuevamente.'
    } }));
  }
  return next(request).pipe(
    tap(() => pwa.serverUnavailable.set(false)),
    catchError(error => {
      if (error instanceof HttpErrorResponse && [0, 502, 503, 504].includes(error.status) && !hasAppError(error)) pwa.serverUnavailable.set(true);
      return throwError(() => error);
    })
  );
};
