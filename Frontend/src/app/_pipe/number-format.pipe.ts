import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'numberFormat'
})
export class NumberFormatPipe implements PipeTransform {
  transform(
    value: number | string | null | undefined,
    options: {
      decimalPlaces?: number;
      locale?: string;
      style?: 'decimal' | 'currency' | 'percent';
      currency?: string;
      currencyDisplay?: 'symbol' | 'code' | 'name';
      useGrouping?: boolean;
    } = {}
  ): string {
    // Handle null, undefined, empty string, and invalid values
    if (value === null || value === undefined || value === '') {
      return '';
    }

    // Convert string to number if needed
    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    
    // Check if the result is a valid number
    if (isNaN(numValue)) {
      console.warn('NumberFormatPipe: Invalid number value', value);
      return '';
    }

    const {
      decimalPlaces = 2,
      locale = 'en-US',
      style = 'decimal',
      currency = 'USD',
      currencyDisplay = 'symbol',
      useGrouping = false
    } = options;
    
    try {
      return numValue.toLocaleString(locale, {
        style,
        currency: style === 'currency' ? currency : undefined,
        currencyDisplay: style === 'currency' ? currencyDisplay : undefined,
        minimumFractionDigits: decimalPlaces,
        maximumFractionDigits: decimalPlaces,
        useGrouping
      });
    } catch (error) {
      console.error('NumberFormatPipe: Error formatting number', error);
      return numValue.toString();
    }
  }
}