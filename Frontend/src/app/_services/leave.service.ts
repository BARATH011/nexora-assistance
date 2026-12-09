import { Injectable } from '@angular/core';
import { differenceInMonths, parseISO } from 'date-fns';

@Injectable({
  providedIn: 'root',
})
export class LeaveService {
  private readonly MONTHLY_ACCRUAL_RATE = 2.5; // 2.5 days per month

  constructor() {}

  /**
   * Calculates the current leave balance based on last balance check date.
   * @param lastCheckDate Date of last leave balance check (string in ISO format or Date object).
   * @param previousBalance Leave balance at the time of the last check.
   * @returns Updated leave balance.
   */
  calculateCurrentLeaveBalance(lastCheckDate: string | Date, previousBalance: number): number {
    const lastDate = typeof lastCheckDate === 'string' ? parseISO(lastCheckDate) : lastCheckDate;
    const currentDate = new Date();

    // Calculate months since the last balance check
    const monthsElapsed = differenceInMonths(currentDate, lastDate);

    // Calculate new leave accrued
    const newLeave = monthsElapsed * this.MONTHLY_ACCRUAL_RATE;

    // Return the updated balance
    return previousBalance + newLeave;
  }
}
