import { Directive, HostListener, OnDestroy, OnInit, Optional } from '@angular/core';
import { FormGroupDirective, NgForm } from '@angular/forms';
import { Subscription } from 'rxjs';
import { AlertService } from '../_services/alert.service';
import Swal from 'sweetalert2';

@Directive({
  selector: 'form:not([noValidationAlert])',
  standalone: true
})
export class FormValidationAlertDirective implements OnInit, OnDestroy {
  private submitSub?: Subscription;
  private static lastAlertTime = 0;

  constructor(
    @Optional() private ngForm?: NgForm,
    @Optional() private formGroupDir?: FormGroupDirective,
    @Optional() private alertService?: AlertService
  ) {}

  ngOnInit(): void {
    const target = this.ngForm || this.formGroupDir;
    if (target && target.ngSubmit) {
      this.submitSub = target.ngSubmit.subscribe(() => {
        this.checkValidationAndAlert();
      });
    }
  }

  @HostListener('submit', ['$event'])
  onNativeFormSubmit(event: Event): void {
    this.checkValidationAndAlert();
  }

  private checkValidationAndAlert(): void {
    const target = this.ngForm || this.formGroupDir;
    if (!target) {
      return;
    }

    // Only alert when the form contains invalid/missing required fields
    if (target.invalid) {
      // Mark all controls as touched so red required validation warnings display
      if (target.form && typeof target.form.markAllAsTouched === 'function') {
        target.form.markAllAsTouched();
      }

      // Prevent duplicate popups within 800ms or if SweetAlert is already open
      const now = Date.now();
      if (
        now - FormValidationAlertDirective.lastAlertTime < 800 ||
        (typeof Swal !== 'undefined' && Swal.isVisible && Swal.isVisible())
      ) {
        return;
      }
      FormValidationAlertDirective.lastAlertTime = now;

      if (this.alertService) {
        this.alertService.showAlert(
          'Warning!',
          'Please fill all the required fields.',
          'warning'
        );
      }
    }
  }

  ngOnDestroy(): void {
    if (this.submitSub) {
      this.submitSub.unsubscribe();
    }
  }
}

/**
 * Common helper function to manually validate a form and trigger the popup alert
 * Can be imported and used anywhere in TS if needed:
 * if (!validateFormAndAlert(f, this.alertService)) return;
 */
export function validateFormAndAlert(
  form: NgForm | FormGroupDirective | any,
  alertService?: AlertService
): boolean {
  if (!form) return true;
  const isInvalid = form.invalid ?? form.form?.invalid ?? false;
  if (isInvalid) {
    if (form.form?.markAllAsTouched) {
      form.form.markAllAsTouched();
    } else if (typeof form.markAllAsTouched === 'function') {
      form.markAllAsTouched();
    }
    if (alertService) {
      alertService.showAlert(
        'Warning!',
        'Please fill all the required fields.',
        'warning'
      );
    }
    return false;
  }
  return true;
}
