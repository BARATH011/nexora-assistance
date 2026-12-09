import { Component, EventEmitter, Output } from '@angular/core';
// import { SharedModule } from '../theme/shared/shared.module';

@Component({
  selector: 'app-context-menu',
  //standalone:true,
  //imports:[SharedModule],
  templateUrl: './context-menu.component.html',
  styleUrls: ['./context-menu.component.scss']
})
export class ContextMenuComponent {
  visible = false;
  x = 0;
  y = 0;
  options = [];

  @Output() optionSelected = new EventEmitter<{ option: any, item: any }>();
  contextItem: any;

  show(event: MouseEvent, item: any, options: any[]): void {
     
    event.preventDefault();
    this.visible = true;
    this.contextItem = item;
    
    const menuWidth = 150; // approximate width of the context menu
    const menuHeight = options.length * 30; // approximate height based on number of options
  
    // Calculate the position
    let x = event.clientX;
    let y = event.clientY;
    //console.log(x,y);
    // Adjust if the menu would overflow the right edge of the screen
    if (x + menuWidth > window.innerWidth) {
      x = window.innerWidth - menuWidth;
    }
  
    // Adjust if the menu would overflow the bottom edge of the screen
    if (y + menuHeight > window.innerHeight) {
      y = window.innerHeight - menuHeight;
    }
    // x=x-260;
    // y=y-20;
   // console.log("after:", x,y);
    this.x = x;
    this.y = y;
    this.options = options;
    console.log("options:",options)
  }

  hide(): void {
    this.visible = false;
  }

  onOptionClick(option: any): void {
   
    this.optionSelected.emit({ option, item: this.contextItem });
    this.hide();
  }

  ngOnInit(): void {
    document.addEventListener('click', this.onDocumentClick.bind(this));
  }
  
  ngOnDestroy(): void {
    document.removeEventListener('click', this.onDocumentClick.bind(this));
  }
  
  onDocumentClick(event: MouseEvent): void {
    if (!this.visible) return;
    this.hide();
  }
}
