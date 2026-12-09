import {
  Injectable,
  Component,
  Input,
  Output,
  EventEmitter,
  NgModule
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';
import { CopyToSeed } from '../_interface/copy-to-config.interface';

// INTERFACES

export interface CopyToOption {
  label: string;
  icon: string;
  action: string;
}

// SERVICE

@Injectable({ providedIn: 'root' })
export class CopyToService {

  private _seed: CopyToSeed | null = null;

  set(seed: CopyToSeed): void {
    this._seed = seed;
  }

  consume(flowKey: string): CopyToSeed | null {
    if (this._seed && this._seed.flowKey === flowKey) {
      const seed = this._seed;
      this._seed = null;
      return seed;
    }
    return null;
  }

  peek(): CopyToSeed | null {
    return this._seed;
  }

  clear(): void {
    this._seed = null;
  }

  hasSeedFor(flowKey: string): boolean {
    return this._seed?.flowKey === flowKey;
  }
}

// BUTTON COMPONENT

@Component({
  selector: 'app-copy-to-button',
  template: `
    <div *ngIf="options && options.length > 0"
         class="btn-group mb-2 me-2"
         ngbDropdown
         [placement]="'bottom-left'">
      <button class="btn btn-sm btn-success"
              ngbDropdownToggle
              type="button"
              [disabled]="disabled">
        Copy To
      </button>
      <div ngbDropdownMenu>
        <a *ngFor="let opt of options"
           class="dropdown-item"
           href="javascript:void(0)"
           (click)="copyToAction.emit(opt.action)">
          <i [class]="opt.icon"></i> {{ opt.label }}
        </a>
      </div>
    </div>
  `
})
export class CopyToButtonComponent {
  @Input() disabled: boolean = false;
  @Input() options: CopyToOption[] = [];
  @Output() copyToAction = new EventEmitter<string>();
}

// MODULE Add CopyToModule to SharedModule imports AND exports

@NgModule({
  declarations: [CopyToButtonComponent],
  imports:      [CommonModule, NgbDropdownModule],
  exports:      [CopyToButtonComponent]
})
export class CopyToModule {}