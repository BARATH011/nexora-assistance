import { Injectable } from '@angular/core';
import Swal from 'sweetalert2';

@Injectable({
  providedIn: 'root'
})
export class AlertService {

  constructor() { }

  private lastAlertTimestamp = 0;

  showAlert(title: string, message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info'): Promise<void> {
    const now = Date.now();
    if (now - this.lastAlertTimestamp < 400 && Swal.isVisible()) {
      return Promise.resolve();
    }
    this.lastAlertTimestamp = now;

    return Swal.fire({
      title: title,
      text: message,
      icon: type,
      confirmButtonColor: '#3085d6',
      confirmButtonText: 'OK'
    }).then(() => { });;
  }

  showRequiredFieldsWarning(message: string = 'Please fill all the required fields.'): Promise<void> {
    return this.showAlert('Warning!', message, 'warning');
  }


  showConfirm(title: string, message: string): Promise<any> {
    return Swal.fire({
      title: title,
      text: message,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes',
      cancelButtonText: 'No'
    });
  }

  promptForInput(title: string, text: string, defaultValue: string = '', readOnly: boolean = false): Promise<any> {
    return Swal.fire({
      title,
      text,
      input: 'text',
      inputValue: defaultValue,
      inputPlaceholder: text,
      showCancelButton: true,
      confirmButtonText: 'Submit',
      cancelButtonText: 'Cancel',
      inputAttributes: {
        //readonly: readOnly ? 'true' : 'false' // SweetAlert2 uses empty string for readonly
      },
    });
  }

  promptForDropdown(
    title: string,
    text: string,
    options: string[],
    defaultValue: string = '',
    readOnly: boolean = false
  ): Promise<any> {
    return Swal.fire({
      title,
      text,
      input: 'select',
      inputOptions: options.reduce((acc, option) => {
        acc[option] = option;
        return acc;
      }, {} as Record<string, string>),
      inputValue: defaultValue,
      showCancelButton: true,
      confirmButtonText: 'Submit',
      cancelButtonText: 'Cancel',
      inputAttributes: {
        readonly: readOnly ? 'true' : undefined
      }
    });
  }
}
