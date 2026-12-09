import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { DattaConfig } from '../app-config';
import { Observable } from 'rxjs';
import { jwtDecode } from 'jwt-decode';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  

  constructor(private http:HttpClient, private router: Router) { }

  
  // login( username, password) : Observable<any> {
  //   return this.http.post<any>(DattaConfig.apiUrl + 'login', { username, password});
  // }

  login(model: any): Observable<any> {
    if (!model || !model.db_name || !model.db_type) {
      throw new Error("Invalid model: db_name and db_type are required.");
    }
  
    const headers = new HttpHeaders({
      'x-database': model.db_type  // Custom header for database selection
    });
  
  //  let url = model.db_type === "demo" ? DattaConfig.demoapiUrl : DattaConfig.apiUrl;
  let url = DattaConfig.apiUrl
    return this.http.post<any>(`${url}login`, model, { headers });
  }

  isLogin() : boolean{
    return !!localStorage.getItem('jwt');
  }

  logout(){
    let url = DattaConfig.apiUrl
    return this.http.get<any>(`${url}logout`);
    //localStorage.removeItem('jwt');
  }

  getToken(): string | null {
    return localStorage.getItem('jwt');
  }

  setToken(token: string): void {
    localStorage.setItem('jwt', token);
    // DAILY LOGIN EXPIRY: Store loginDate if not present
    if (!localStorage.getItem('loginDate')) {
      const today = new Date();
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const day = String(today.getDate()).padStart(2, '0');
      localStorage.setItem('loginDate', `${year}-${month}-${day}`);
    }
  }

  removeToken(): void {
    localStorage.removeItem('jwt');
    // DAILY LOGIN EXPIRY: Remove loginDate as well
    localStorage.removeItem('loginDate');
  }

  // DAILY LOGIN EXPIRY: Clear all stored authentication data
  clearAuthData(): void {
    localStorage.removeItem('jwt');
    localStorage.removeItem('loginDate');
    localStorage.removeItem('currentUser');
    localStorage.clear();
  }

  isTokenExpired(token?: string): boolean {
    if (!token) token = this.getToken();
    if (!token) return true;

    const decoded: any = jwtDecode(token);
    if (!decoded.exp) return false;

    const expirationDate = new Date(0);
    expirationDate.setUTCSeconds(decoded.exp);
console.log('expirationDate:',expirationDate.valueOf() +'<'+ new Date().valueOf());
    return expirationDate.valueOf() < new Date().valueOf();
  }

  checkToken(){
    const token = this.getToken();
    if (!token || this.isTokenExpired(token)) {
      this.router.navigate(['/auth/signin']);
      return false;
    }
    return true;
  }


  getUserAccess(user_id: any) {
    return this.http.get<UserAccess[]>(`${DattaConfig.apiUrl}useraccess/${user_id}`);
  }

  getDatabase(): Observable<any> {
     
   
  
  //  let url = model.db_type === "demo" ? DattaConfig.demoapiUrl : DattaConfig.apiUrl;
  let url = DattaConfig.apiUrl
    return this.http.get<any>(`${url}getDatabase`);
  }
}

export interface UserAccess {
  menu_id: string;
  canView: boolean;
  canEdit: boolean;
  canAddNew: boolean;
  canList: boolean;
  is_view?: boolean;
  is_edit?: boolean;
  is_addnew?: boolean;
  is_fullaccess?: boolean;
}
 
