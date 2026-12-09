import { Injectable } from '@angular/core';
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { AlertService } from './alert.service';

@Injectable({
  providedIn: 'root'
})
export class DateValidationService {

  // Known field names across screens that represent "Document Date"
  private defaultDocDateKeys: string[] = [
    'invoice_date',
    'doc_date',
    'document_date',
    'order_date',
    'quote_date',
    'receipt_date',
    'return_date',
    'credit_date',
    'enquiry_date',
    'dc_date',
    'contract_date',
    'service_call_date',
    'completion_date',
    'request_date'
  ];

  constructor(private alertService?: AlertService) {}

  /**
   * Compare two date values (YYYY-MM-DD or Date or string).
   * Document Date must NOT exceed Posting Date.
   *
   * @param documentDate Document date value
   * @param postingDate Posting date value
   * @returns true if valid (docDate <= postingDate or either is empty), false if invalid (docDate > postingDate)
   */
  isValidDocumentDate(
    documentDate: string | Date | null | undefined,
    postingDate: string | Date | null | undefined
  ): boolean {
    if (!documentDate || !postingDate) {
      return true; // Allow submission or validation to proceed if one of the dates is not entered yet
    }

    const doc = this.normalizeDate(documentDate);
    const posting = this.normalizeDate(postingDate);

    if (!doc || !posting) {
      return true;
    }

    // Document Date must be less than or equal to Posting Date
    return doc.getTime() <= posting.getTime();
  }

  /**
   * Validates document date and posting date from a model object or individual date strings.
   * If invalid and showAlert is true, displays a warning alert dialog via AlertService.
   *
   * @param target Either a model object containing the dates, or a document date string/Date
   * @param postingDate Optional posting date string/Date if the first param is a document date
   * @param options Configuration options (custom keys, labels, alert flag)
   * @returns boolean true if valid, false if invalid
   */
  validateDocumentAndPostingDate(
    target: any,
    postingDate?: string | Date | null,
    options?: {
      docDateKey?: string;
      postingDateKey?: string;
      showAlert?: boolean;
      docLabel?: string;
      postingLabel?: string;
      customMessage?: string;
    }
  ): boolean {
    const opts = {
      showAlert: true,
      docLabel: 'Document Date',
      postingLabel: 'Posting Date',
      ...options
    };

    let docVal: any;
    let postingVal: any;

    if (typeof target === 'object' && target !== null && !(target instanceof Date)) {
      // Extract posting date from model
      const postingKey = opts.postingDateKey || 'posting_date';
      postingVal = target[postingKey] || target['postingDate'];

      // Extract document date from model
      if (opts.docDateKey && target[opts.docDateKey] !== undefined) {
        docVal = target[opts.docDateKey];
      } else {
        // Auto-detect document date field from common keys
        for (const key of this.defaultDocDateKeys) {
          if (target[key]) {
            docVal = target[key];
            break;
          }
        }
      }
    } else {
      docVal = target;
      postingVal = postingDate;
    }

    const isValid = this.isValidDocumentDate(docVal, postingVal);

    if (!isValid && opts.showAlert) {
      const message =
        opts.customMessage ||
        `${opts.docLabel} should not exceed ${opts.postingLabel}.`;
      if (this.alertService) {
        this.alertService.showAlert('Validation Error', message, 'warning');
      } else {
        alert(message);
      }
    }

    return isValid;
  }

  /**
   * Helper to normalize any date input (string YYYY-MM-DD, DD/MM/YYYY, or Date object)
   * into a Date object stripped of time for exact date-only comparison.
   */
  normalizeDate(dateInput: string | Date | null | undefined): Date | null {
    if (!dateInput) return null;

    if (dateInput instanceof Date) {
      return new Date(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate());
    }

    if (typeof dateInput === 'string') {
      const trimmed = dateInput.trim();
      if (!trimmed) return null;

      // Handle ISO / standard YYYY-MM-DD or YYYY/MM/DD
      if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(trimmed)) {
        const parts = trimmed.split(/[-/T]/);
        const year = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const day = parseInt(parts[2], 10);
        return new Date(year, month, day);
      }

      // Handle DD.MM.YYYY or DD-MM-YYYY or DD/MM/YYYY
      if (/^\d{1,2}[./-]\d{1,2}[./-]\d{4}/.test(trimmed)) {
        const parts = trimmed.split(/[./-]/);
        const day = parseInt(parts[0], 10);
        const month = parseInt(parts[1], 10) - 1;
        const year = parseInt(parts[2], 10);
        return new Date(year, month, day);
      }

      const parsed = new Date(trimmed);
      if (!isNaN(parsed.getTime())) {
        return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
      }
    }

    return null;
  }

  /**
   * Angular Reactive Forms Validator Factory for cross-field date comparison.
   *
   * @param docControlName Name of the document date form control
   * @param postingControlName Name of the posting date form control
   */
  static formValidator(
    docControlName: string = 'document_date',
    postingControlName: string = 'posting_date'
  ): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const docCtrl = control.get(docControlName);
      const postingCtrl = control.get(postingControlName);

      if (!docCtrl || !postingCtrl || !docCtrl.value || !postingCtrl.value) {
        return null;
      }

      const docDate = new Date(docCtrl.value);
      const postingDate = new Date(postingCtrl.value);

      if (docDate > postingDate) {
        const error = { documentDateExceedsPostingDate: true };
        docCtrl.setErrors({ ...docCtrl.errors, ...error });
        return error;
      } else {
        if (docCtrl.errors && docCtrl.errors['documentDateExceedsPostingDate']) {
          delete docCtrl.errors['documentDateExceedsPostingDate'];
          if (Object.keys(docCtrl.errors).length === 0) {
            docCtrl.setErrors(null);
          }
        }
        return null;
      }
    };
  }
}
