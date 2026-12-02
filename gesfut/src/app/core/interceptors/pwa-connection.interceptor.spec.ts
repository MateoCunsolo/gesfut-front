import { TestBed } from '@angular/core/testing';
import { HttpClient, HttpContext, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { pwaConnectionInterceptor, SKIP_CONNECTION_BANNER } from './pwa-connection.interceptor';
import { PwaService } from '../services/pwa.service';

describe('pwaConnectionInterceptor SKIP_CONNECTION_BANNER', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let pwa: { online: ReturnType<typeof signal<boolean>>; serverUnavailable: ReturnType<typeof signal<boolean>> };

  beforeEach(() => {
    pwa = { online: signal(true), serverUnavailable: signal(false) };
    TestBed.configureTestingModule({
      providers: [
        { provide: PwaService, useValue: pwa },
        provideHttpClient(withInterceptors([pwaConnectionInterceptor])),
        provideHttpClientTesting()
      ]
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
  });

  afterEach(() => ctrl.verify());

  it('sin el token, un error de red notifica el banner', () => {
    let status: number | undefined;
    http.get('/api/v1/auth/google/config').subscribe({ error: (e: HttpErrorResponse) => status = e.status });
    ctrl.expectOne('/api/v1/auth/google/config').error(new ProgressEvent('error'));
    expect(status).toBe(0);
    expect(pwa.serverUnavailable()).toBeTrue();
  });

  it('con SKIP_CONNECTION_BANNER el mismo error no notifica el banner y se propaga', () => {
    let status: number | undefined;
    http.get('/api/v1/auth/google/config', { context: new HttpContext().set(SKIP_CONNECTION_BANNER, true) })
      .subscribe({ error: (e: HttpErrorResponse) => status = e.status });
    ctrl.expectOne('/api/v1/auth/google/config').error(new ProgressEvent('error'));
    expect(status).toBe(0);
    expect(pwa.serverUnavailable()).toBeFalse();
  });
});