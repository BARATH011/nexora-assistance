import { Component, Input, Output, EventEmitter } from '@angular/core';

@Component({
  selector: 'app-select-box',
   
  templateUrl: './select-box.component.html',
  styleUrl: './select-box.component.scss'
})
export class SelectBoxComponent {
  @Input() options: { name: string, id: any }[] = [];
  @Input() placeholder: string = 'Select an option';
  @Output() selectionChange = new EventEmitter<any>();

  dropdownOpen = false;
  selectedOption: { name: string, id: any } | null = null;

  toggleDropdown(): void {
    this.dropdownOpen = !this.dropdownOpen;
  }

  selectOption(option: { name: string, id: any }): void {
    this.selectedOption = option;
    this.selectionChange.emit(option.id);
    this.dropdownOpen = false;
  }
}
