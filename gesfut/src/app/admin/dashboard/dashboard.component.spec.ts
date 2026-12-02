import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { DashboardComponent } from './dashboard.component';
import { DashboardService } from '../../core/services/dashboard.service';
import { TournamentService } from '../../core/services/tournament/tournament.service';
import { AdminService } from '../../core/services/manager/admin.service';
import { TeamService } from '../../core/services/tournament/team.service';
import { AlertService } from '../../core/services/alert.service';
import { OnboardingGuideComponent } from '../onboarding-guide/onboarding-guide.component';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;

  beforeEach(async () => {
    localStorage.setItem(OnboardingGuideComponent.HIDDEN_KEY, '1');
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [
        provideRouter([]),
        DashboardService,
        { provide: TournamentService, useValue: {
          getTournamentShortList: () => of([]),
          getTournamentShort: () => of(null),
          isMyTournament: () => of(false),
          tournamentExists: () => of(false),
          getTournamentFull: () => of(null),
        } },
        { provide: AdminService, useValue: { getTeams: () => of([]) } },
        { provide: TeamService, useValue: { createMultipleTeams: () => of({ createdCount: 0 }) } },
        { provide: AlertService, useValue: { successAlert: () => {}, errorAlert: () => {}, saherdLinkAlert: () => Promise.resolve({ isConfirmed: false }) } },
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => localStorage.removeItem(OnboardingGuideComponent.HIDDEN_KEY));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
