// import { HttpClient, HttpHeaders } from '@angular/common/http';
// import { Injectable } from '@angular/core';
// import { DattaConfig } from 'src/app/app-config';
// import { Observable, throwError } from "rxjs";
// @Injectable({
//   providedIn: 'root'
// })
// export class ApiService {
//   //headers: HttpHeaders | { [header: string]: string | string[]; };
   
//   constructor(private http:HttpClient) { 
    
//   }

//   get( method :string) : Observable<any> {
//     const jwtToken = localStorage.getItem('jwt');

//     // Create headers object with Authorization header containing the JWT
//     const headers = new HttpHeaders({
//       'Authorization': `Bearer ${jwtToken}`,
//       'Content-Type': 'application/json',
//       'x-database':  localStorage.getItem('db_name')
//     });

//     return this.http.get<any>(DattaConfig.apiUrl + method, {headers:headers});
//   }
//   delete( method :string) : Observable<any> {
//     const jwtToken = localStorage.getItem('jwt');

//     // Create headers object with Authorization header containing the JWT
//     const headers = new HttpHeaders({
//       'Authorization': `Bearer ${jwtToken}`,
//       'Content-Type': 'application/json',
//       'x-database':  localStorage.getItem('db_name')
//     });

//     return this.http.delete<any>(DattaConfig.apiUrl + method, {headers:headers});
//   }

//   post( method :string, data : object, options: any = {}) : Observable<any> {
//     const jwtToken = localStorage.getItem('jwt');

//     // Create headers object with Authorization header containing the JWT
//     const headers = new HttpHeaders({
//       'Authorization': `Bearer ${jwtToken}`,
//       'x-database':  localStorage.getItem('db_name')
//     });

//     return this.http.post<any>(DattaConfig.apiUrl + method, data, {
//       responseType: options.responseType || 'json',
//       headers:headers});
//   }

//   put( method :string, data : object, options: any = {}) : Observable<any> {
//     const jwtToken = localStorage.getItem('jwt');

//     // Create headers object with Authorization header containing the JWT
//     const headers = new HttpHeaders({
//       'Authorization': `Bearer ${jwtToken}`,
//       'x-database':  localStorage.getItem('db_name')
//     });

//     return this.http.put<any>(DattaConfig.apiUrl + method, data, {
//       responseType: options.responseType || 'json',
//       headers:headers});
//   }


//   getStartOfMonth(): string {
//     let currentDate = new Date();
//     let startOfMonthDate = new Date(currentDate.getFullYear(),currentDate.getMonth(), 1, currentDate.getHours()).toISOString();
    
//     return startOfMonthDate.slice(0, 10);
//   }
//   getCurrentDate(): string{
//     let currentDate = new Date();
//     return currentDate.toISOString().slice(0, 10);
//   }

//   getPrevMonth(): string {
//     const d = new Date();
//     d.setMonth(d.getMonth()-1);

//     // // Handle year increment if month addition crosses year boundary
//     // if (d.getMonth() !== (date.getMonth()) % 12) {
//     //   d.setDate(0);
//     // }

//     return d.toISOString().slice(0, 10);
//   }
// }



import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { DattaConfig } from 'src/app/app-config';
import { Observable, throwError } from "rxjs";
import { LoadingService } from 'src/app/_services/loading.service';
import { catchError } from 'rxjs/operators';
@Injectable({
  providedIn: 'root',
})
export class ApiService {
  baseUrl: any;

  constructor(
    private http: HttpClient,
    private loadingService: LoadingService,
  ) {}
  private getHeaders(): HttpHeaders {
    return new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem('jwt')}`,
      'x-database': localStorage.getItem('db_name') || '',
    });
  }
  private handleError(error: any): Observable<never> {
    console.error('API Error:', error);
    return throwError(() => error);
  }

  private withLoading<T>(
    obs: Observable<T>,
    showLoader: boolean,
  ): Observable<T> {
    if (showLoader) this.loadingService.show();

    return new Observable<T>((observer) => {
      obs.subscribe({
        next: (value) => observer.next(value),
        error: (err) => {
          if (showLoader) this.loadingService.hide();
          observer.error(err);
        },
        complete: () => {
          if (showLoader) this.loadingService.hide();
          observer.complete();
        },
      });
    });
  }

  ///////WITH LOADING INDICATOR//////

  get(method: string, showLoader: boolean = true): Observable<any> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem('jwt')}`,
      'Content-Type': 'application/json',
      'x-database': localStorage.getItem('db_name') || '',
    });

    const request = this.http.get<any>(DattaConfig.apiUrl + method, {
      headers,
    });
    return this.withLoading(request, showLoader);
  }

  post(
    method: string,
    data: object,
    options: any = {},
    showLoader: boolean = true,
  ): Observable<any> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem('jwt')}`,
      'x-database': localStorage.getItem('db_name') || '',
    });

    const request = this.http.post<any>(DattaConfig.apiUrl + method, data, {
      responseType: options.responseType || 'json',
      headers,
    });

    return this.withLoading(request, showLoader);
  }

  postExcel(
    method: string,
    body: any,
    showLoader: boolean = true,
  ): Observable<Blob> {
    const request = this.http
      .post(DattaConfig.apiUrl + method, body, {
        headers: this.getHeaders(),
        responseType: 'blob',
      })
      .pipe(catchError(this.handleError));

    return this.withLoading(request, showLoader);
  }

  put(
    method: string,
    data: object,
    options: any = {},
    showLoader: boolean = true,
  ): Observable<any> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem('jwt')}`,
      'x-database': localStorage.getItem('db_name') || '',
    });

    const request = this.http.put<any>(DattaConfig.apiUrl + method, data, {
      responseType: options.responseType || 'json',
      headers,
    });

    return this.withLoading(request, showLoader);
  }

  delete(method: string, showLoader: boolean = true): Observable<any> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem('jwt')}`,
      'Content-Type': 'application/json',
      'x-database': localStorage.getItem('db_name') || '',
    });

    const request = this.http.delete<any>(DattaConfig.apiUrl + method, {
      headers,
    });
    return this.withLoading(request, showLoader);
  }

  upload(
    method: string,
    formData: FormData,
    showLoader: boolean = true,
  ): Observable<any> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem('jwt')}`,
      'x-database': localStorage.getItem('db_name') || '',
    });

    const request = this.http.post<any>(DattaConfig.apiUrl + method, formData, {
      headers,
    });

    return this.withLoading(request, showLoader);
  }

  //////WITHOUT LOADERS//////

  getWithoutLoader(method: string): Observable<any> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem('jwt')}`,
      'Content-Type': 'application/json',
      'x-database': localStorage.getItem('db_name') || '',
    });

    const request = this.http.get<any>(DattaConfig.apiUrl + method, {
      headers,
    });
    return this.withLoading(request, false);
  }

  postWithoutLoader(
    method: string,
    data: object,
    options: any = {},
  ): Observable<any> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem('jwt')}`,
      'x-database': localStorage.getItem('db_name') || '',
    });

    const request = this.http.post<any>(DattaConfig.apiUrl + method, data, {
      responseType: options.responseType || 'json',
      headers,
    });

    return this.withLoading(request, false);
  }

  putWithoutLoader(
    method: string,
    data: object,
    options: any = {},
  ): Observable<any> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem('jwt')}`,
      'x-database': localStorage.getItem('db_name') || '',
    });

    const request = this.http.put<any>(DattaConfig.apiUrl + method, data, {
      responseType: options.responseType || 'json',
      headers,
    });

    return this.withLoading(request, false);
  }

  deleteWithoutLoader(method: string): Observable<any> {
    const headers = new HttpHeaders({
      Authorization: `Bearer ${localStorage.getItem('jwt')}`,
      'Content-Type': 'application/json',
      'x-database': localStorage.getItem('db_name') || '',
    });

    const request = this.http.delete<any>(DattaConfig.apiUrl + method, {
      headers,
    });
    return this.withLoading(request, false);
  }

  getEnquiryProductCodeList(): Observable<any> {
    return this.getWithoutLoader('common/getDropdownData');
  }

  /////other utility functions/////

  getStartOfMonth(): string {
    let currentDate = new Date();
    let startOfMonthDate = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      1,
      currentDate.getHours(),
    ).toISOString();
    return startOfMonthDate.slice(0, 10);
  }

  getCurrentDate(): string {
    let currentDate = new Date();
    return currentDate.toISOString().slice(0, 10);
  }

  getPrevMonth(): string {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    return d.toISOString().slice(0, 10);
  }
}
