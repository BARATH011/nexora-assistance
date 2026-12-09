// angular import
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

// ---------------------------------------------------------------------------
//  Shared Nexora Enterprise brand mark  (Angular port of the React component)
//
//  Single source of truth for the animated logo image (breathing animation)
//  and the "NEXORA" / looping-typed "Enterprise..." wordmark. Use it in the
//  sidebar header (expanded + collapsed) and on the login screen so the mark,
//  its animation and its colours stay identical everywhere the brand appears.
//
//    <app-nexora-logo></app-nexora-logo>                     full lockup, md
//    <app-nexora-logo size="lg" [light]="true"></app-nexora-logo>
//    <app-nexora-logo [showText]="false" [size]="34"></app-nexora-logo>  icon only
// ---------------------------------------------------------------------------

type LogoSize = 'sm' | 'md' | 'lg' | number;

const ICON_SIZES: Record<string, number> = { sm: 20, md: 30, lg: 40 };
const BASE_ICON_SIZE = 34;
// NEXORA is the dominant element of the lockup; "Enterprise..." sits under it
// as the smaller supporting line. Ratios measured off the sidebar reference.
const BASE_NEXORA_REM = 1.5;
const BASE_ENTERPRISE_REM = 0.7;
const ENTERPRISE_TEXT = 'Enterprise...';   // word that gets the typing animation
const ENTERPRISE_LETTER_SPACING_PX = 4;

@Component({
  selector: 'app-nexora-logo',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './nexora-logo.component.html',
  styleUrls: ['./nexora-logo.component.scss'],
})
export class NexoraLogoComponent {
  /** brand mark image (drop a copy in assets/ to avoid the external request) */
  @Input() logoUrl = 'assets/images/nexora-mark.png';
  /** flips "NEXORA" to white for dark / coloured backgrounds — the "O" stays orange */
  @Input() light = false;
  /** false renders just the animated icon (no wordmark) */
  @Input() showText = true;

  private _size: LogoSize = 'md';
  @Input() set size(value: LogoSize) {
    this._size = value === undefined || value === null ? 'md' : value;
  }

  readonly nexoraLetters = ['N', 'E', 'X', 'O', 'R', 'A'];
  readonly enterpriseText = ENTERPRISE_TEXT;

  private readonly NEXORA_TEXT_COLOR = '#57534E';
  private readonly ORANGE = '#F97316';        // "Enterprise" + the fixed "O"

  get iconSize(): number {
    return typeof this._size === 'number'
      ? this._size
      : ICON_SIZES[this._size] || ICON_SIZES['md'];
  }

  private get scale(): number {
    return this.iconSize / BASE_ICON_SIZE;
  }

  get nexoraFontSize(): string {
    return `${(BASE_NEXORA_REM * this.scale).toFixed(2)}rem`;
  }

  get enterpriseFontSize(): string {
    return `${(BASE_ENTERPRISE_REM * this.scale).toFixed(2)}rem`;
  }

  /**
   * Full revealed width of the typed word. Plain text undershoots once
   * letter-spacing (and bold uppercase glyphs) are added — pad generously so
   * the whole word always clears before the hold.
   */
  get typingWidth(): string {
    const len = ENTERPRISE_TEXT.length;
    return `calc(${len}ch + ${len * ENTERPRISE_LETTER_SPACING_PX}px + 6px)`;
  }

  letterColor(letter: string): string {
    if (letter === 'O') {
      return this.ORANGE;
    }
    return this.light ? '#FFFFFF' : this.NEXORA_TEXT_COLOR;
  }
}
