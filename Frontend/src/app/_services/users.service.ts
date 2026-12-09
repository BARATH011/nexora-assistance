import { Injectable } from '@angular/core';
import { ApiService } from './api.service';
import { firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class UsersService {

  constructor(private apiService: ApiService,) { }

  getEmpDetails() {
    const empDetails = localStorage.getItem('empDetails');

    // Ensure empDetails is not null before parsing
    if (!empDetails) {
      return {}; // Return an empty object if no data is found
    }

    try {
      const loginuserData = JSON.parse(empDetails);
      return loginuserData || {}; // Return parsed data or empty object
    } catch (error) {
      console.error('Error parsing empDetails from localStorage:', error);
      return {}; // Return empty object in case of error
    }
  }
  getLoggedInUserId(): number | null {
    const currentUser = localStorage.getItem('currentUser');

    if (!currentUser) {
      return null;
    }

    try {
      const parsed = JSON.parse(currentUser);
      return parsed?.data?.user?.id ?? null;
    } catch (error) {
      console.error('Error parsing currentUser from localStorage:', error);
      return null;
    }
  }

  getLocalCurrency() {
    const localCurrency = localStorage.getItem('localCurrency');

    // Ensure empDetails is not null before parsing
    if (!localCurrency) {
      return {}; // Return an empty object if no data is found
    }

    try {
      const localCurrencyData = JSON.parse(localCurrency);
      return localCurrencyData || {}; // Return parsed data or empty object
    } catch (error) {
      console.error('Error parsing empDetails from localStorage:', error);
      return {}; // Return empty object in case of error
    }
  }

  getEnableProductImage(): string {
    let enable_product_image: any;

    enable_product_image = localStorage.getItem('enable_product_image');

    return enable_product_image || 0;
  }

}
