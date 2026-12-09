import { Directive, ElementRef, HostListener, Input, OnInit } from '@angular/core';
import { NumberFormatPipe } from '../_pipe/number-format.pipe';

@Directive({
  selector: '[appFormatOnBlur]'
})
export class FormatOnBlurDirective implements OnInit {
  @Input() formatOptions: any = { useGrouping: false }; // Disable comma separators
  private inputElement: HTMLInputElement;

  constructor(
    private el: ElementRef,
    private numberFormatPipe: NumberFormatPipe
  ) {
    this.inputElement = this.el.nativeElement;
  }

  ngOnInit() {
    this.formatValue();
  }

  @HostListener('focus', ['$event'])
  onFocus(event: FocusEvent) {
    const rawValue = this.inputElement.value.replace(/[^0-9.-]/g, '');
    this.inputElement.value = rawValue;
    this.inputElement.type = 'text'; // Avoid number validation issues
  }

  @HostListener('blur', ['$event'])
  onBlur(event: FocusEvent) {
    this.formatValue();
  }

  private formatValue() {
    const rawValue = this.inputElement.value;

    if (!rawValue) return;

    const numericValue = parseFloat(rawValue.toString().replace(/[^0-9.-]/g, ''));

    if (!isNaN(numericValue)) {
      this.inputElement.type = 'text';
      // Force no commas by overriding formatOptions
      const options = { ...this.formatOptions, useGrouping: false };
      this.inputElement.value = this.numberFormatPipe.transform(numericValue, options);
    } else {
      this.inputElement.value = '';
    }
  }

  // @HostListener('keydown', ['$event']) onKeyDown(event: KeyboardEvent) {
  //   const allowedKeys = ['Backspace', 'Tab', 'ArrowLeft', 'ArrowRight'];
  //   if (!/[0-9.-]|Backspace|Tab|Arrow|Delete/.test(event.key)) {
  //     event.preventDefault();
  //   }

  // }

    @HostListener('keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    // Always allow copy/paste/cut/select-all shortcuts
    const isClipboardShortcut =
      (event.ctrlKey || event.metaKey) &&
      ['a', 'c', 'v', 'x'].includes(event.key.toLowerCase());
    if (isClipboardShortcut) {
      return;
    }

    const allowedKeys = ['Backspace', 'Tab', 'ArrowLeft', 'ArrowRight', 'Delete', 'Enter', 'Escape'];
    if (allowedKeys.includes(event.key)) {
      return;
    }

    if (!/^[0-9.-]$/.test(event.key)) {
      event.preventDefault();
    }
  }

  @HostListener('paste', ['$event'])
  onPaste(event: ClipboardEvent) {
    event.preventDefault();
    const pasted = event.clipboardData?.getData('text') ?? '';

    // Keep only digits, minus, and decimal point
    let cleaned = pasted.replace(/[^0-9.-]/g, '');

    // Collapse multiple decimal points, keep only the first
    const parts = cleaned.split('.');
    if (parts.length > 2) {
      cleaned = parts[0] + '.' + parts.slice(1).join('');
    }

    // Insert cleaned text at the cursor position instead of overwriting the whole field,
    // so paste behaves naturally even if the field already has a partial value
    const start = this.inputElement.selectionStart ?? this.inputElement.value.length;
    const end = this.inputElement.selectionEnd ?? this.inputElement.value.length;
    const current = this.inputElement.value;
    const newValue = current.slice(0, start) + cleaned + current.slice(end);

    this.inputElement.value = newValue;

    // Fire an input event so ngModel picks up the change
    this.inputElement.dispatchEvent(new Event('input', { bubbles: true }));
  }
}