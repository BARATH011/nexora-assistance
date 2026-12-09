import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'indianCurrency'
})
export class IndianCurrencyPipe implements PipeTransform {
  transform(
    value: number | string | null | undefined,
    minDigitsOrFormat?: number | string | { decimalPlaces?: number; min?: number; max?: number; useGrouping?: boolean },
    maxDigits?: number
  ): string {
    // Handle null, undefined, and empty string
    if (value === null || value === undefined || value === '') {
      return '';
    }

    let numValue: number;
    if (typeof value === 'number') {
      numValue = value;
    } else if (typeof value === 'string') {
      // Remove any existing commas or spaces
      const cleanStr = value.replace(/,/g, '').trim();
      if (!cleanStr) return '';
      numValue = Number(cleanStr);
    } else {
      numValue = Number(value);
    }

    if (isNaN(numValue)) {
      console.warn('IndianCurrencyPipe: Invalid number value', value);
      return '';
    }

    // Parse fraction digit options
    let min = 2;
    let max = 2;
    let useGrouping = true;

    if (typeof minDigitsOrFormat === 'number') {
      min = minDigitsOrFormat;
      max = typeof maxDigits === 'number' ? maxDigits : minDigitsOrFormat;
    } else if (typeof minDigitsOrFormat === 'string') {
      // Support Angular style digitsInfo e.g. '1.2-2' or '1.0-0'
      const match = minDigitsOrFormat.match(/^\d+\.(\d+)-(\d+)$/);
      if (match) {
        min = parseInt(match[1], 10);
        max = parseInt(match[2], 10);
      }
    } else if (minDigitsOrFormat && typeof minDigitsOrFormat === 'object') {
      if (minDigitsOrFormat.decimalPlaces !== undefined) {
        min = minDigitsOrFormat.decimalPlaces;
        max = minDigitsOrFormat.decimalPlaces;
      }
      if (minDigitsOrFormat.min !== undefined) min = minDigitsOrFormat.min;
      if (minDigitsOrFormat.max !== undefined) max = minDigitsOrFormat.max;
      if (minDigitsOrFormat.useGrouping !== undefined) useGrouping = minDigitsOrFormat.useGrouping;
    }

    try {
      return numValue.toLocaleString('en-IN', {
        minimumFractionDigits: min,
        maximumFractionDigits: max,
        useGrouping
      });
    } catch (error) {
      console.error('IndianCurrencyPipe: Error formatting number', error);
      return numValue.toFixed(max);
    }
  }
}
