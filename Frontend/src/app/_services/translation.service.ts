import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface LanguageOption {
  code: string;
  googleCode: string;
  label: string;
  nativeLabel: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'EN', googleCode: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'TA', googleCode: 'ta', label: 'தமிழ் (Tamil)', nativeLabel: 'தமிழ்' },
  { code: 'ML', googleCode: 'ml', label: 'മലയാളം (Malayalam)', nativeLabel: 'മലയാളം' },
];

@Injectable({
  providedIn: 'root'
})
export class TranslationService {
  readonly supportedLanguages = SUPPORTED_LANGUAGES;

  private currentLangSubject = new BehaviorSubject<string>('EN');
  public currentLang$: Observable<string> = this.currentLangSubject.asObservable();

  constructor() {
    const saved = localStorage.getItem('app_language') || 'EN';
    this.currentLangSubject.next(saved);
  }

  getCurrentLang(): string {
    return this.currentLangSubject.value;
  }

  init(): void {
    const saved = this.getCurrentLang();
    if (saved && saved !== 'EN') {
      const lang = this.supportedLanguages.find(l => l.code === saved);
      if (lang) {
        this.setGoogleCookie(lang.googleCode);
        this.triggerCombo(lang.googleCode, false);
      }
    }
  }

  setLanguage(code: string): void {
    const current = this.getCurrentLang();
    const target = this.supportedLanguages.find(l => l.code === code) || this.supportedLanguages[0];

    if (target.code === 'EN') {
      this.clearGoogleCookie();
      localStorage.setItem('app_language', 'EN');
      this.currentLangSubject.next('EN');

      if (current !== 'EN') {
        // Clean restore of original English without Google Translate DOM modifications
        window.location.reload();
      }
      return;
    }

    localStorage.setItem('app_language', target.code);
    this.currentLangSubject.next(target.code);
    this.setGoogleCookie(target.googleCode);
    this.triggerCombo(target.googleCode, true);
  }

  private triggerCombo(googleCode: string, reloadFallback = true): void {
    const combo = document.querySelector('.goog-te-combo') as HTMLSelectElement | null;
    if (combo) {
      combo.value = googleCode;
      combo.dispatchEvent(new Event('change'));
      return;
    }

    let attempts = 0;
    const interval = setInterval(() => {
      attempts++;
      const retryCombo = document.querySelector('.goog-te-combo') as HTMLSelectElement | null;
      if (retryCombo) {
        clearInterval(interval);
        retryCombo.value = googleCode;
        retryCombo.dispatchEvent(new Event('change'));
      } else if (attempts > 15) {
        clearInterval(interval);
        if (reloadFallback) {
          window.location.reload();
        }
      }
    }, 100);
  }

  private setGoogleCookie(langCode: string): void {
    const cookieVal = `/auto/${langCode}`;
    const host = window.location.hostname;

    document.cookie = `googtrans=${cookieVal}; path=/;`;
    if (host && !host.includes('localhost') && !/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
      document.cookie = `googtrans=${cookieVal}; domain=.${host}; path=/;`;
    }
  }

  private clearGoogleCookie(): void {
    const host = window.location.hostname;

    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    document.cookie = 'googtrans=/auto/en; path=/;';

    if (host && !host.includes('localhost') && !/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; domain=.' + host + '; path=/;';
      document.cookie = `googtrans=/auto/en; domain=.${host}; path=/;`;
    }
  }
}
