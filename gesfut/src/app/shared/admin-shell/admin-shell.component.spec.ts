import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { AlertService } from '../../core/services/alert.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { SessionService } from '../../core/services/manager/session.service';
import { TournamentService } from '../../core/services/tournament/tournament.service';
import { AdminSidebarComponent } from './admin-shell.component';

@Component({ standalone: true, template: '' })
class BlankStub {}

describe('AdminSidebarComponent', () => {
  let fixture: ComponentFixture<AdminSidebarComponent>;
  let dashboard: DashboardService;
  let setActive: jasmine.Spy;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminSidebarComponent],
      providers: [
        provideRouter([{ path: 'admin/tournaments/:code', component: BlankStub }]),
        DashboardService,
        { provide: TournamentService, useValue: {
          setTeamsToInitTournament() {},
          setDateToInitTournament() {},
          setNewTeamToInitTournament() {},
        } },
        { provide: SessionService, useValue: {
          loggingOut: false,
          userData: of({ name: '', lastName: '', token: '', role: '' }),
          revokeToken() { return Promise.resolve(); },
          clearUserSession() {},
        } },
        { provide: AlertService, useValue: {} },
      ],
    }).compileComponents();

    dashboard = TestBed.inject(DashboardService);
    setActive = spyOn(dashboard, 'setActiveTournamentComponent').and.callThrough();
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/admin/tournaments/TESTCOD');
    dashboard.setHaveParticipants(true);
    fixture = TestBed.createComponent(AdminSidebarComponent);
    fixture.detectChanges();
  });

  function tournamentButtons(): HTMLButtonElement[] {
    return Array.from(fixture.nativeElement.querySelectorAll('.tournament-block button.side-item')) as HTMLButtonElement[];
  }

  function button(label: string): HTMLButtonElement {
    const found = tournamentButtons().find(b => (b.textContent || '').trim() === label);
    expect(found).withContext(label).toBeTruthy();
    return found as HTMLButtonElement;
  }

  it('en load-result, el clic en Este torneo o Compartir no llama a setActiveTournamentComponent', () => {
    dashboard.setActiveTournamentComponent('load-result');
    setActive.calls.reset();
    fixture.detectChanges();

    const labels = tournamentButtons().map(b => (b.textContent || '').trim());
    expect(labels).toEqual(['Inicio', 'Equipos', 'Fixture', 'Tabla', 'Premios', 'Compartir']);
    for (const b of tournamentButtons()) {
      expect(b.getAttribute('aria-disabled')).withContext((b.textContent || '').trim()).toBe('true');
      b.click();
    }
    expect(setActive).not.toHaveBeenCalled();

    fixture.componentInstance.goTournament('inicio');
    fixture.componentInstance.goTournament('equipos');
    fixture.componentInstance.goTournament('fixture');
    fixture.componentInstance.goTournament('tabla');
    fixture.componentInstance.goTournament('premios');
    fixture.componentInstance.share();
    expect(setActive).not.toHaveBeenCalled();
  });

  it('fuera de load-result navega normal', () => {
    dashboard.setActiveTournamentComponent('recap');
    setActive.calls.reset();
    fixture.detectChanges();

    for (const label of ['Inicio', 'Equipos', 'Fixture', 'Tabla', 'Premios', 'Compartir']) {
      expect(button(label).getAttribute('aria-disabled')).withContext(label).toBeNull();
    }

    button('Inicio').click();
    expect(setActive).toHaveBeenCalledWith('recap');
    setActive.calls.reset();
    button('Equipos').click();
    expect(setActive).toHaveBeenCalledWith('list-teams-tournament');
    setActive.calls.reset();
    button('Fixture').click();
    expect(setActive).toHaveBeenCalledWith('match-days');
    setActive.calls.reset();
    button('Tabla').click();
    expect(setActive).toHaveBeenCalledWith('leaderboard');
    setActive.calls.reset();
    button('Premios').click();
    expect(setActive).toHaveBeenCalledWith('prizes');
  });
});
