import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class SharedService {
  private querySource = new BehaviorSubject<string>('');
  currentQuery = this.querySource.asObservable();

  updateQuery(query: string) {
    this.querySource.next(query);
  }
}
