import { setLastTournament } from '../../core/utils/last-tournament';
import { ChangeDetectorRef, Component} from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl } from '@angular/forms';
import { TOURNAMENT_NAME_FORBIDDEN_MESSAGE, tournamentNameHasForbiddenChars } from '../../core/utils/tournament-name';
import { ChangeDetectionStrategy } from '@angular/core';

import { Router } from '@angular/router';
import { TournamentRequest } from '../../core/models/tournamentRequest';
import { AdminService } from '../../core/services/manager/admin.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { AlertService } from '../../core/services/alert.service';
import { AuthService } from '../../core/services/manager/auth.service';
import { SpinnerComponent } from '../../shared/spinner/spinner.component';
import { HttpErrorResponse } from '@angular/common/http';
import { SetupScorebandComponent } from '../setup-shared/setup-scoreband.component';
import { initialsOf } from '../setup-shared/setup-helpers';
@Component({
    selector: 'app-create-tournament',
    imports: [ReactiveFormsModule, SpinnerComponent, SetupScorebandComponent],
    templateUrl: './create-tournament.component.html',
    styleUrls: ['../setup-shared/setup-board.scss', './create-tournament.component.scss', './create-tournament.desktop.scss', './create-tournament.board.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush
})

export class CreateTournamentComponent {
  createTournamentForm: FormGroup;
  isloding = false;
  constructor(
    private dashboardService: DashboardService,
    private adminService: AdminService,
    private alertService: AlertService,
    private fb: FormBuilder, 
    private router: Router,
    private authService: AuthService,
    private cd: ChangeDetectorRef

  ) {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      const desktop = window.matchMedia('(min-width: 1024px)');
      const apply = () => { this.placeholder = desktop.matches ? 'Ej: Liga del Barrio' : 'Ingrese nombre del torneo'; this.cd.markForCheck(); };
      this.placeholder = desktop.matches ? 'Ej: Liga del Barrio' : 'Ingrese nombre del torneo';
      desktop.addEventListener?.('change', apply);
    }
    this.createTournamentForm = this.fb.group({
      name: ['', [
        Validators.required, 
        Validators.minLength(3), 
        Validators.maxLength(50),
        Validators.pattern(/^\S(?:.*\S)?$/),
        (c: AbstractControl) => tournamentNameHasForbiddenChars(c.value) ? { forbiddenChars: true } : null
      ]],
    });
    
  }


  /** Desde 1024 px el campo muestra un ejemplo; en mobile queda el texto de siempre. */
  placeholder = 'Ingrese nombre del torneo';

  /** Reglas del nombre, con el mismo criterio de los validadores reales. */
  get rules(): { id: string; text: string; ok: boolean }[] {
    const value = String(this.name?.value ?? '');
    const len = value.length;
    return [
      { id: 'required', text: 'El nombre del torneo es obligatorio', ok: value.trim().length > 0 },
      { id: 'length', text: 'Debe tener entre 3 y 50 caracteres', ok: len >= 3 && len <= 50 },
      { id: 'chars', text: 'Solo puede contener letras, números y espacios', ok: len > 0 && !tournamentNameHasForbiddenChars(value) },
    ];
  }

  get previewName(): string { return String(this.name?.value ?? '').trim(); }
  get previewInitials(): string { return initialsOf(this.previewName); }

  get name() {
    return this.createTournamentForm.get('name');
  }

  onSubmit() {
    if (this.isloding) return; // Auditoria 22/10: evita doble envio (creaba 2 torneos)
    if (this.createTournamentForm.valid) {
      const tournament: TournamentRequest = { name: this.name?.value };
      this.isloding = true;
      this.adminService.createTournament(tournament).subscribe({
        next: (response) => {
          setLastTournament(response.toString(), this.name?.value ?? '');
          this.alertService.successAlert(this.name?.value.toUpperCase() + ' CREADO CORRECTAMENTE');
          this.router.navigate([`/admin/tournaments/${response}`]);
          this.dashboardService.setHaveParticipants(false);
        },
        error:(err: HttpErrorResponse) => {
          this.isloding = false;
            try {
              const errorObj = JSON.parse(err.error);
              this.alertService.errorAlert(errorObj.error);
            } catch (parseError) {
              this.alertService.errorAlert(err.status === 0 ? 'No pudimos conectar con el servidor. Revisá tu conexión e intentá de nuevo: el nombre sigue cargado.' : 'No se pudo crear el torneo. Intentá de nuevo.');
            }
            if (err.status !== 0) this.authService.serverNotResponding(err); // Loop 11: sin red pisaba el mensaje propio
            this.cd.markForCheck(); 
          }
      });
    } else {
      if (this.createTournamentForm.get('name')?.errors?.['required']) {
        this.alertService.errorAlert('El nombre del torneo es obligatorio');
      } else if (this.createTournamentForm.get('name')?.errors?.['minlength']) {
        this.alertService.errorAlert('El nombre del torneo debe tener al menos 3 caracteres');
      } else if (this.createTournamentForm.get('name')?.errors?.['maxlength']) {
        this.alertService.errorAlert('El nombre del torneo no puede tener más de 50 caracteres');
      } else if (this.createTournamentForm.get('name')?.errors?.['forbiddenChars']) {
        this.alertService.errorAlert(TOURNAMENT_NAME_FORBIDDEN_MESSAGE);
      } else if (this.createTournamentForm.get('name')?.errors?.['pattern']) {
        this.alertService.errorAlert('El nombre del torneo no puede contener espacios al inicio o al final');
      }
      this.createTournamentForm.markAllAsTouched();
    }
  }
    
  changeComponent(component:string){
    this.dashboardService.setActiveDashboardAdminComponent(component);
  }
  
}
