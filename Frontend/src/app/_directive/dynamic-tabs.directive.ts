import { Directive, ViewContainerRef } from '@angular/core';

@Directive({
  selector: '[appDynamicTabs]',
  standalone: true
})
export class DynamicTabsDirective {

  constructor(public viewContainer: ViewContainerRef) {}

}
