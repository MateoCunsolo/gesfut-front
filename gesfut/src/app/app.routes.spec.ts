import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, Routes, provideRouter } from '@angular/router';
import { AUTH_ALIAS_REDIRECTS, routes } from './app.routes';

@Component({ selector: 'app-stub', standalone: true, template: '' })
class StubComponent {}

/** D3: /login, /auth, /signup y /register redirigen a /auth/login o /auth/signup sin chocar con ':code' ni con los links con token. */
describe('rutas de auth (D3)', () => {
  const stubRoutes: Routes = [
    ...AUTH_ALIAS_REDIRECTS,
    {
      path: 'auth',
      children: [
        { path: 'login', component: StubComponent },
        { path: 'signup', component: StubComponent },
        { path: 'reset-password', component: StubComponent },
        { path: 'verify-email/:token', component: StubComponent },
      ],
    },
    { path: ':code/:section', component: StubComponent },
    { path: ':code', component: StubComponent },
  ];

  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter(stubRoutes)] });
    router = TestBed.inject(Router);
  });

  async function go(url: string): Promise<string> {
    await router.navigateByUrl(url);
    return router.url;
  }

  it('/login y /auth van a /auth/login', async () => {
    expect(await go('/login')).toBe('/auth/login');
    expect(await go('/auth')).toBe('/auth/login');
  });

  it('/signup y /register van a /auth/signup', async () => {
    expect(await go('/signup')).toBe('/auth/signup');
    expect(await go('/register')).toBe('/auth/signup');
  });

  it('conservan los query params y el fragment', async () => {
    expect(await go('/login?expired=1')).toBe('/auth/login?expired=1');
    expect(await go('/register?ref=abc#seccion')).toBe('/auth/signup?ref=abc#seccion');
  });

  it('no pisan las rutas reales de /auth ni los links con token', async () => {
    expect(await go('/auth/login')).toBe('/auth/login');
    expect(await go('/auth/signup')).toBe('/auth/signup');
    expect(await go('/auth/reset-password#t=abc123')).toBe('/auth/reset-password#t=abc123');
    expect(await go('/auth/verify-email/tok123')).toBe('/auth/verify-email/tok123');
  });

  it('solo redirigen la URL exacta: otros códigos siguen siendo códigos de torneo', async () => {
    expect(await go('/loginx')).toBe('/loginx');
    expect(await go('/mi-torneo/tabla')).toBe('/mi-torneo/tabla');
    expect(await go('/login/tabla')).toBe('/login/tabla');
  });

  it('en la tabla real los alias van antes de "auth" y de ":code"', () => {
    const paths = routes.map(r => r.path);
    const codeAt = paths.indexOf(':code');
    const authAt = paths.findIndex(p => p === 'auth');
    for (const alias of AUTH_ALIAS_REDIRECTS) {
      const at = routes.indexOf(alias);
      expect(at).withContext(alias.path ?? '').toBeGreaterThan(-1);
      expect(alias.pathMatch).toBe('full');
      expect(at).toBeLessThan(codeAt);
    }
    // El alias '/auth' va antes de la ruta con loadChildren (la que tiene el mismo path).
    const authLoad = routes.findIndex(r => r.path === 'auth' && !!r.loadChildren);
    expect(routes.indexOf(AUTH_ALIAS_REDIRECTS[1])).toBeLessThan(authLoad);
    expect(authAt).toBeGreaterThan(-1);
  });
});
