import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';


@Injectable({
  providedIn: 'root'
})
export class JsonConversionService {
   
  private apiUrl = 'https://convertjsonapi.onrender.com/';
  
  constructor(private http: HttpClient) { }

  getPDFConvertJson(file: File): Observable<any> {
    // Create FormData for file upload
    const formData = new FormData();
    formData.append('file', file, file.name);

    // Set headers for file upload (FormData automatically sets Content-Type to multipart/form-data)
    const headers = new HttpHeaders();

    return this.http.post<any>(
      `${this.apiUrl}convert/po-pdf`,
      formData,
      { headers,  responseType: 'json', }
    ).pipe(
      map((response: any) => {
        console.log("response:",response)
        if (response.success) {
          return response.data; // Return the actual data
        } else {
          throw new Error(response.message || 'Failed to convert PDF');
        }
      }),
      catchError((error: any) => {
        console.error('Error converting PDF:', error);
        return throwError(() => new Error(
          error.error?.message || error.message || 'Unknown error occurred during conversion'
        ));
      })
    );
  }

  // Optional: Add a method to check if the API is available
  checkApiHealth(): Observable<any> {
    return this.http.get(`${this.apiUrl}health`).pipe(
      catchError((error: any) => {
        console.error('API health check failed:', error);
        return throwError(() => new Error('API service is unavailable'));
      })
    );
  }
}