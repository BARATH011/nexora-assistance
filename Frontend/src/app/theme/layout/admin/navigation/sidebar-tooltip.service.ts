import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class SidebarTooltipService {
  private tooltipEl: HTMLElement | null = null;
  private timer: any = null;

  show(target: HTMLElement, text: string) {
    this.clear();
    if (!text || !target) return;

    // Smooth 60ms delay to prevent flashing while quickly moving cursor
    this.timer = setTimeout(() => {
      const rect = target.getBoundingClientRect();
      if (!rect || rect.width === 0) return;

      const el = document.createElement('div');
      el.className = 'nx-sidebar-floating-tooltip';
      el.innerHTML = `
        <span class="nx-tooltip-arrow"></span>
        <span class="nx-tooltip-text">${text}</span>
      `;

      // Position anchored to the right of the sidebar item, vertically centered
      el.style.position = 'fixed';
      el.style.left = `${Math.round(rect.right + 10)}px`;
      el.style.top = `${Math.round(rect.top + rect.height / 2)}px`;
      el.style.zIndex = '99999';

      document.body.appendChild(el);
      this.tooltipEl = el;

      // Animate in
      requestAnimationFrame(() => {
        if (this.tooltipEl) {
          this.tooltipEl.classList.add('nx-tooltip-active');
        }
      });
    }, 60);
  }

  hide() {
    this.clear();
  }

  private clear() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.tooltipEl) {
      const current = this.tooltipEl;
      this.tooltipEl = null;
      current.classList.remove('nx-tooltip-active');
      current.classList.add('nx-tooltip-exit');
      setTimeout(() => {
        if (current && current.parentNode) {
          current.parentNode.removeChild(current);
        }
      }, 150);
    }
  }
}
