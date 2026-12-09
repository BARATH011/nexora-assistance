import { Directive, Input } from '@angular/core';
import { AbstractControl, NG_VALIDATORS, ValidationErrors, Validator } from '@angular/forms';
import { DateValidationService } from '../_services/date-validation.service';

/**
 * Directive for template-driven validation comparing Document Date against Posting Date.
 * 
 * Usage:
 * <input type="date" name="invoice_date" [(ngModel)]="model.invoice_date" [maxPostingDate]="model.posting_date" />
 */
@Directive({
  selector: '[maxPostingDate]',
  providers: [
    {
      provide: NG_VALIDATORS,
      useExisting: MaxPostingDateDirective,
      multi: true
    }
  ]
})
export class MaxPostingDateDirective implements Validator {
  @Input('maxPostingDate') postingDate: string | Date | null | undefined;

  constructor(private dateValidationService: DateValidationService) {}

  validate(control: AbstractControl): ValidationErrors | null {
    if (!control.value || !this.postingDate) {
      return null;
    }

    const isValid = this.dateValidationService.isValidDocumentDate(control.value, this.postingDate);
    return isValid ? null : { documentDateExceedsPostingDate: true };
  }
}
