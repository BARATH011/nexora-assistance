import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ModalContentService {

  constructor() { }
  private contentSubject = new BehaviorSubject<string>('');

  setContent(content: string) {
    this.contentSubject.next(content);
  }

  getContent(): Observable<string> {
    return this.contentSubject.asObservable();
  }
}
