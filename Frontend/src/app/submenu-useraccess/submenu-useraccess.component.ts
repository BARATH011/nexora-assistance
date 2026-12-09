import { Component, Input, Output, EventEmitter } from '@angular/core';
//import { SharedModule } from 'src/app/theme/shared/shared.module';

@Component({
  selector: 'app-submenu-useraccess',
  // standalone:true,
  // imports:[SharedModule],
  templateUrl: './submenu-useraccess.component.html',
  styleUrl: './submenu-useraccess.component.scss'
})
export class SubmenuUseraccessComponent {
   // Input to accept the submenu items from the parent component
    @Input() menuItems: any[] = [];
    @Input() level:any = 0;
    @Output() accessChanged = new EventEmitter<{ submenu: any, accessType: string, value: boolean }>();
    constructor(){
      console.log("menuItems:",this.menuItems);
    }
   // Output to emit when a checkbox is changed
  
   trackByMenuId(index: number, menu: any): number {
    return menu.menu_id;
  }
   // Method to handle checkbox changes
   onAccessChange(submenu: any, accessType: string, event: any): void {
     const value = event.target.checked;
     this.accessChanged.emit({ submenu, accessType, value });
   }

   toggleChild(node: any) {
  	 
    node.showChildren = !node.showChildren;
    
  }
}
