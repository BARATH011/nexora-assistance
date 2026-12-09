import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class RoundingService {

  constructor() { }

  // Round to nearest 0.05 (for 11.520 → 11.50)
  roundToNearest(value: number, increment: number = 0.05): number {
    return Math.round(value / increment) * increment;
  }

  // Calculate round off difference (+/- adjustment)
  getRoundOffDifference(original: number, rounded: number): number {
    return rounded - original;
  }
}