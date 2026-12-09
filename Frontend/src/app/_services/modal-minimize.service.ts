// import { Injectable } from '@angular/core';

// @Injectable({
//   providedIn: 'root'
// })
// export class ModalMinimizeService {
//   private minimizedIds: string[] = [];
//   readonly maxMinimized = 5;

//   canMinimize(): boolean {
//     return this.minimizedIds.length < this.maxMinimized;
//   }

//   register(id: string): number {
//     if (!this.minimizedIds.includes(id)) {
//       this.minimizedIds.push(id);
//     }
//     return this.minimizedIds.indexOf(id);
//   }

//   unregister(id: string): void {
//     const index = this.minimizedIds.indexOf(id);
//     if (index > -1) {
//       this.minimizedIds.splice(index, 1);
//     }
//   }
// }


import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ModalMinimizeService {

  private minimizedIds: string[] = [];
  private preferredPositions = new Map<string, number>();
  private closeAllSubject = new Subject<void>();
  readonly closeAll$ = this.closeAllSubject.asObservable();

  readonly maxMinimized = 5;

  canMinimize(): boolean {
    return this.minimizedIds.length < this.maxMinimized;
  }

  register(id: string): number {
    const existingIndex = this.minimizedIds.indexOf(id);

    if (existingIndex !== -1) {
      return this.preferredPositions.get(id) ?? existingIndex;
    }

    let position = this.preferredPositions.get(id);

    const occupiedPositions = this.minimizedIds.map(
      existingId => this.preferredPositions.get(existingId)
    );

    if (position === undefined || occupiedPositions.includes(position)) {
      position = 0;

      while (occupiedPositions.includes(position)) {
        position++;
      }
    }

    this.preferredPositions.set(id, position);
    this.minimizedIds.push(id);

    return position;
  }

  unregister(id: string): void {
    const index = this.minimizedIds.indexOf(id);

    if (index > -1) {
      this.minimizedIds.splice(index, 1);
    }
  }

  release(id: string): void {
    this.unregister(id);
    this.preferredPositions.delete(id);
  }

  clearAll(): void {
  this.minimizedIds = [];
  this.preferredPositions.clear();
  this.closeAllSubject.next();
}
}
