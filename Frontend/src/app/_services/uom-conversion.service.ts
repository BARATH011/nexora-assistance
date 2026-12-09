// uom-conversion.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { DattaConfig } from 'src/app/app-config';
import { ApiService } from './api.service';

interface UomConversion {
  baseUnit: string;
  alternateUnit: string;
  conversionFactor: number;
  roundUp: boolean;
}

interface ApiResponse {
  success: boolean;
  data: UomConversion[];
  message?: string;
}

 
@Injectable({
  providedIn: 'root'
})
export class UomConversionService {
  // Conversion data structure based on the provided table
  // private conversions = {
  //   'Ltr': {
  //     'Drum': { factor: 250, roundUp: false }
  //   },
  //   'Kg': {
  //     'Ton': { factor: 1000, roundUp: false }
  //   },
  //   'Nos': {
  //     'Pair': { factor: 2, roundUp: false },
  //     'Dzn': { factor: 12, roundUp: false }
  //   }
  // };
 
  private apiUrl = DattaConfig.apiUrl+"uomconversion" // Replace with your API endpoint
 // private conversions = new BehaviorSubject<UomConversion[]>([]);
  private isLoading = new BehaviorSubject<boolean>(false);
  conversions:any;
  constructor(private http: HttpClient,
     private apiService: ApiService,
  ) { }

  // Initialize service by fetching conversions from API
  initialize() {
   
     this.apiService.get('uomconversion/getByBaseUom')
      .subscribe({
        next: (data) => {
          if (data.status == "success") {
              this.conversions = data.data;
          } else {
           throw new Error(data.message || 'Failed to load UOM conversions');
          }
        },
        error: (error) => {
          console.error('Error generating PDF:', error);
          // Handle error (show toast/message)
        },
        complete: () => {
          
        }
      });
    // return this.http.get<ApiResponse>(this.apiUrl).pipe(
    //   tap(response => {
    //      alert("-----"+ response);
    //     if (response.success) {
    //       this.conversions.next(response.data);
    //     } else {
    //       throw new Error(response.message || 'Failed to load UOM conversions');
    //     }
    //   }),
    //   map(() => true),
    //   catchError(error => {
    //     this.isLoading.next(false);
    //     console.error('API Error:', error);
    //     return throwError(() => new Error('Failed to initialize UOM service'));
    //   })
      
    // );
  }

  // Get all available base units
  getBaseUnits(): string[] {
    return Object.keys(this.conversions);
  }

  // Get alternative units for a base unit
  getAlternativeUnits(baseUnit: string): string[] {
    return this.conversions[baseUnit] ? Object.keys(this.conversions[baseUnit]) : [];
  }

  // Convert from base unit to alternative unit
  convertToAlternative(value: number, baseUnit: number, altUnit: number): number {
    console.log("this.conversions:",this.conversions)
    if (!this.conversions[baseUnit]?.[altUnit]) {
      throw new Error(`No conversion found from ${baseUnit} to ${altUnit}`);
    }

    const conversion = this.conversions[baseUnit][altUnit];
    let result = value / conversion.conversion_factor;
    
    if (conversion.roundUp) {
      result = Math.ceil(result);
    }
    
    return result;
  }

  // Convert from alternative unit to base unit
  convertToBase(value: number, baseUnit: number, altUnit: number): number {
    if (!this.conversions[baseUnit]?.[altUnit]) {
      throw new Error(`No conversion found from ${altUnit} to ${baseUnit}`);
    }

    const conversion = this.conversions[baseUnit][altUnit];
    let result = value * conversion.conversion_factor;
    
    return result;
  }

  // Add new conversion
  addConversion(baseUnit: string, altUnit: string, factor: number, roundUp: boolean = false) {
    if (!this.conversions[baseUnit]) {
      this.conversions[baseUnit] = {};
    }
    
    this.conversions[baseUnit][altUnit] = { factor, roundUp };
  }
}