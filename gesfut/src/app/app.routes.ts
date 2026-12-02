import { Routes} from '@angular/router';

import { adminAuthGuard } from './core/guards/admin-auth.guard';
import { isAuthGuard } from './core/guards/is-auth.guard';

import { ResetPasswordComponent } from './auth/reset-password/reset-password.component';

/**
 * D3: alias de las pantallas de auth. Redirigen con pathMatch 'full' (conservan query params y fragment) y van antes de
 * 'auth' y de ':code', para que "login", "signup" y "register" no se tomen como código de torneo.
 * No pisan /auth/** (verify-email/:token, reset-password#t=…): 'auth' solo redirige cuando la URL es exactamente /auth.
 */
export const AUTH_ALIAS_REDIRECTS: Routes = [
    { path: 'login', redirectTo: 'auth/login', pathMatch: 'full' },
    { path: 'auth', redirectTo: 'auth/login', pathMatch: 'full' },
    { path: 'signup', redirectTo: 'auth/signup', pathMatch: 'full' },
    { path: 'register', redirectTo: 'auth/signup', pathMatch: 'full' },
];

export const routes: Routes = [
    {
        path: '', loadComponent: () => import('./guest/landing/landing.component').then(m => m.LandingComponent),
        canActivate: [isAuthGuard]
    },
    ...AUTH_ALIAS_REDIRECTS,
    {
        path: 'auth', loadChildren : () => import('./auth/auth.routes').then(m =>m.AUTH_ROUTES),
        canActivate: [isAuthGuard]
    },
    {
        path: 'admin', loadChildren: () => import('./admin/admin.routes').then(m => m.ADMIN_ROUTES),
        canActivate: [adminAuthGuard]
    },
    // Tema 7: paginas legales publicas (sin guard), antes de ':code' para que no se tomen como codigo de torneo.
    { path: 'terminos', loadComponent: () => import('./pages/legal-page/legal-page.component').then(m => m.LegalPageComponent), data: { title: 'T\u00e9rminos y Condiciones' } },
    { path: 'privacidad', loadComponent: () => import('./pages/legal-page/legal-page.component').then(m => m.LegalPageComponent), data: { title: 'Pol\u00edtica de Privacidad' } },
    {
      path: ':code/:section', loadComponent: () => import('./pages/public-page/public-page.component').then(m => m.PublicPageComponent)
    },
    {
      path: ':code', loadComponent: () => import('./pages/public-page/public-page.component').then(m => m.PublicPageComponent)
    }
   
];
