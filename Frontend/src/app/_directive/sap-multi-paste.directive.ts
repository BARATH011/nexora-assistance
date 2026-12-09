import { Directive, EventEmitter, HostListener, Input, Output, ElementRef } from '@angular/core';

export interface SapMultiPasteData {
  /** All parsed items as a flat array of non-empty string values */
  items: string[];
  /** 2D array representing rows and columns (e.g. if copying multiple columns from Excel) */
  rows: string[][];
  /** The row index passed into the directive (useful when used inside *ngFor / FormArray) */
  startIndex: number;
  /** Raw unparsed clipboard text */
  rawText: string;
}

@Directive({
  selector: '[appSapMultiPaste], [sapMultiPaste]',
  standalone: false
})
export class SapMultiPasteDirective {
  @Input() pasteRowIndex: number = 0;
  @Input() multiPasteEnabled: boolean = true;
  @Input() splitDelimiters: RegExp = /[\r\n]+/; // Default splits by newlines (Excel rows)

  @Output() multiPaste = new EventEmitter<SapMultiPasteData>();

  constructor(private el: ElementRef<HTMLInputElement | HTMLTextAreaElement>) {}

  @HostListener('paste', ['$event'])
  onPaste(event: ClipboardEvent): void {
    if (!this.multiPasteEnabled) return;

    const clipboardData = event.clipboardData || (window as any).clipboardData;
    if (!clipboardData) return;

    const pastedText = clipboardData.getData('text') || '';
    if (!pastedText) return;

    // Split rows by line break
    const rawLines = pastedText.split(/[\r\n]+/);
    const validLines = rawLines
      .map(line => line.trim())
      .filter(line => line.length > 0);

    // If there is only 1 line and no tabs/commas, allow default single-value paste behavior
    const hasMultipleRows = validLines.length > 1;
    const hasMultipleColumns = validLines.length > 0 && /[\t,;]/.test(validLines[0]);

    if (!hasMultipleRows && !hasMultipleColumns) {
      return; // Regular single value paste, let native behavior proceed untouched
    }

    // Intercept multi-item paste
    event.preventDefault();

    // Parse into 2D grid (rows & columns)
    const rows: string[][] = validLines.map(line => 
      line.split(/[\t,;]/).map(col => col.trim()).filter(col => col.length > 0)
    );

    // Flat items (e.g. primary column values)
    const items: string[] = rows.map(r => r[0]).filter(Boolean);

    // Emit event with full multi-item payload
    this.multiPaste.emit({
      items,
      rows,
      startIndex: this.pasteRowIndex,
      rawText: pastedText
    });
  }
}
