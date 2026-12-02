import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { UserComponent } from './user.component';
import { PwaService } from '../../core/services/pwa.service';

describe('UserComponent', () => {
  let component: UserComponent;
  let fixture: ComponentFixture<UserComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UserComponent],
      providers: [
        provideRouter([]),
        {
          provide: PwaService,
          useValue: {
            canOfferInstall: () => false,
            installing: () => false,
            installAvailable: () => false,
            iosInstallHelp: () => false,
            standalone: () => false,
            message: () => '',
            install: async () => undefined,
          }
        }
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(UserComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
