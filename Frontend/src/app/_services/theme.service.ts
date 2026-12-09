import { Injectable } from '@angular/core';

export interface ThemePalette {
  /** value written to <html data-palette> and persisted */
  name: string;
  /** label shown in the selector */
  label: string;
  /** true for the two-tone "X + Y" palettes */
  combo?: boolean;
}

/**
 * The 12 selectable colour palettes. Colours themselves live ONCE in
 * `src/scss/_theme-palettes.scss` (as `:root[data-palette="<name>"]` blocks and
 * matching `.palette-swatch--<name>` chips); this list is only names + labels.
 */
export const THEME_PALETTES: ThemePalette[] = [
  { name: 'orange', label: 'Orange' },
  { name: 'blue', label: 'Blue' },
  { name: 'green', label: 'Green' },
  { name: 'red', label: 'Red' },
  { name: 'purple', label: 'Purple' },
  { name: 'maroon', label: 'Maroon' },
  { name: 'orange-purple', label: 'Orange + Purple', combo: true },
  { name: 'blue-green', label: 'Blue + Green', combo: true },
  { name: 'purple-orange', label: 'Purple + Orange', combo: true },
  { name: 'red-blue', label: 'Red + Blue', combo: true },
  { name: 'red-maroon', label: 'Red + Maroon', combo: true },
  { name: 'green-purple', label: 'Green + Purple', combo: true },
];

@Injectable({
  providedIn: 'root'
})
export class ThemeService {

  readonly palettes = THEME_PALETTES;

  constructor() { }

  /**
   * Legacy per-variable overrides that the centralised theme now derives from
   * `--primary-color` / `data-palette` / `data-theme`. The old settings screen
   * still persists them in the `theme` localStorage blob with hard-coded hex
   * (e.g. `table-header-background: #113399`); applying those as inline styles
   * on <html> pins them and breaks palette / dark-mode switching (most visibly
   * on the data tables). Never write these — the stylesheet owns them now.
   */
  private static readonly SUPERSEDED_VARS = new Set<string>([
    'table-header-background',
    'table-header-text-color',
    'menu-active-color',
    'menu-dark-background',
    'menu-dark-text-color',
    'submenu-background',
    'header-dark-background',
    'header-dark-text-color',
  ]);

  setTheme(theme: { [key: string]: string }): void {
    Object.entries(theme).forEach(([variable, value]) => {
      this.updateVariable(variable, value);
    });

    // Save to localStorage
    localStorage.setItem('theme', JSON.stringify(theme));
  }

  /** Strip any stale inline overrides for centrally-owned tokens from <html>. */
  private clearSupersededInlineVars(): void {
    const style = document.documentElement.style;
    ThemeService.SUPERSEDED_VARS.forEach((v) => style.removeProperty(`--${v}`));
  }

  loadTheme(defaultTheme: { [key: string]: string } = {}): void {
    this.clearSupersededInlineVars();
    try {

      const theme = JSON.parse(localStorage.getItem('theme') || '{}');
      if (theme && Object.keys(theme).length) {
        this.setTheme(theme);
      } else if (Object.keys(defaultTheme).length) {
        this.setTheme(defaultTheme);
      }
    } catch (error) {
      console.error('Error loading theme:', error);
      if (Object.keys(defaultTheme).length) {
        this.setTheme(defaultTheme);
      }
    }
  }

  private updateVariable(variable: string, value: string): void {
    if (ThemeService.SUPERSEDED_VARS.has(variable)) {
      // centrally owned now — make sure any earlier inline pin is gone
      document.documentElement.style.removeProperty(`--${variable}`);
      return;
    }
    document.documentElement.style.setProperty(`--${variable}`, value);
  }

  // ---- Light / dark mode ---------------------------------------------------
  private readonly MODE_KEY = 'theme-mode';

  getMode(): 'light' | 'dark' {
    return localStorage.getItem(this.MODE_KEY) === 'dark' ? 'dark' : 'light';
  }

  setMode(mode: 'light' | 'dark'): void {
    const root = document.documentElement;
    if (mode === 'dark') {
      root.setAttribute('data-theme', 'dark');
    } else {
      root.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem(this.MODE_KEY, mode);
    } catch {
      /* storage unavailable — ignore */
    }
  }

  toggleMode(): 'light' | 'dark' {
    const next = this.getMode() === 'dark' ? 'light' : 'dark';
    this.setMode(next);
    return next;
  }

  loadMode(): void {
    this.setMode(this.getMode());
  }

  // ---- Colour palette ----------------------------------------------------
  private readonly PALETTE_KEY = 'theme-palette';
  private readonly DEFAULT_PALETTE = 'blue-green';

  getPalette(): string {
    const saved = localStorage.getItem(this.PALETTE_KEY);
    return this.palettes.some((p) => p.name === saved) ? (saved as string) : this.DEFAULT_PALETTE;
  }

  /** Applies a palette globally (writes <html data-palette> + persists). */
  setPalette(name: string): void {
    const valid = this.palettes.some((p) => p.name === name) ? name : this.DEFAULT_PALETTE;
    document.documentElement.setAttribute('data-palette', valid);
    try {
      localStorage.setItem(this.PALETTE_KEY, valid);
    } catch {
      /* storage unavailable — ignore */
    }
  }

  loadPalette(): void {
    this.setPalette(this.getPalette());
  }
}
