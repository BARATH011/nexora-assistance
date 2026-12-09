import { Injectable } from '@angular/core';
import { HttpClient, HttpParams, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { ApiService } from './api.service';
import { AlertService } from './alert.service';
import { ModalService } from './modal.service';
import { AddexchangeRateComponent } from '../masters/exchange-rate/addexchange-rate/addexchange-rate/addexchange-rate.component';

export interface ExchangeRateResponse {
  base: string;
  rates: { [key: string]: number };
  date?: string;
  timestamp?: number;
}

export interface ConversionResult {
  fromCurrency: string;
  toCurrency: string;
  amount: number;
  convertedAmount: number;
  rate: number;
  date: string;
}

@Injectable({
  providedIn: 'root'
})
export class ExchangeRateService {
  // private apiUrl = 'https://api.exchangerate-api.com/v4/latest/';
  // Alternative free API: https://api.exchangerate.host/latest
  // private apiUrl = 'https://api.exchangerate.host/latest';
  private apiUrl = 'https://v6.exchangerate-api.com/v6/e2e28e4ec480ab23abbf5c42/latest/';
  conversions: any;
  constructor(private http: HttpClient, 
    private apiService: ApiService, 
    private alertService: AlertService, 
    private modalService: ModalService,) { }

  getConvertRate(currency_id: string, document_date: string, onRateAdded?: () => void): Observable<number> {
    const rateAddedCallback = onRateAdded; 
    // Return the observable directly
    let rate = this.apiService.post('exchangerate/getConvertRate', { currency_id, document_date })
      .pipe(
        map((response: any) => {

          console.log("response:", response);
          if (response.status === "success") {
            const rate = response.data;
            if (rate === null || rate === undefined) {
              throw new Error(`Exchange rate for currency ${currency_id} on ${document_date} not found`);
            }
            return rate.exchange_rate;
          } else {
          this.alertService.showAlert("Warning!", response.message, "warning").then(() => {
            const modalRef = this.modalService.showStaticModal('lg', 'Add Exchange Rate', AddexchangeRateComponent);
            if (modalRef && rateAddedCallback) {
              modalRef.result
                .then(() => rateAddedCallback())
                .catch(() => rateAddedCallback());
            }
          });

            throw new Error(response.message || 'Failed to fetch exchange rate');
          }
        }),
        catchError((error: any) => {
          console.error(`Error fetching exchange rate for ${currency_id}:`, error);

          // Provide more specific error messages
          let errorMessage = 'Unknown error occurred';

          if (error.error?.message) {
            errorMessage = error.error.message;
          } else if (error.message) {
            errorMessage = error.message;
          } else if (error.status === 404) {
            errorMessage = `Exchange rate service unavailable for currency ${currency_id}`;
          } else if (error.status === 500) {
            errorMessage = 'Internal server error while fetching exchange rate';
          }

          return throwError(() => new Error(errorMessage));
        })
      );
    return rate;
  }

  // Get exchange rates for a specific base currency
  getExchangeRates(baseCurrency: string = 'USD'): Observable<ExchangeRateResponse> {
    const url = `${this.apiUrl}${baseCurrency}`;

    return this.http.get<ExchangeRateResponse>(url).pipe(
      catchError(this.handleError)
    );
  }

  // Convert amount from one currency to another
  convertCurrency(
    fromCurrency: string,
    toCurrency: string,
    amount: number
  ): Observable<ConversionResult> {
    return this.getExchangeRates(fromCurrency).pipe(
      map(response => {
        const rate = response.rates[toCurrency];
        if (!rate) {
          throw new Error(`Exchange rate for ${toCurrency} not found`);
        }

        return {
          fromCurrency,
          toCurrency,
          amount,
          convertedAmount: amount * rate,
          rate,
          date: response.date || new Date().toISOString().split('T')[0]
        };
      }),
      catchError(this.handleError)
    );
  }

  // Get available currencies
  getAvailableCurrencies(): Observable<string[]> {
    return this.getExchangeRates('USD').pipe(
      map(response => Object.keys(response.rates))
    );
  }

  // Get multiple exchange rates at once
  getMultipleRates(baseCurrency: string, targetCurrencies: string[]): Observable<{ [key: string]: number }> {
    return this.getExchangeRates(baseCurrency).pipe(
      map(response => {
        const result: { [key: string]: number } = {};
        targetCurrencies.forEach(currency => {
          if (response.rates[currency]) {
            result[currency] = response.rates[currency];
          }
        });
        return result;
      })
    );
  }

  // Error handling
  private handleError(error: any): Observable<never> {
    console.error('API Error:', error);
    let errorMessage = 'An error occurred while fetching exchange rates';

    if (error.error instanceof ErrorEvent) {
      // Client-side error
      errorMessage = error.error.message;
    } else {
      // Server-side error
      errorMessage = `Error Code: ${error.status}\nMessage: ${error.message}`;
    }

    return throwError(() => new Error(errorMessage));
  }
}