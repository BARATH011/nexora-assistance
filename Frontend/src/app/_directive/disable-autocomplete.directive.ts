import { Directive, ElementRef, AfterViewInit } from '@angular/core';

@Directive({
  selector: 'input'
})
export class DisableAutocompleteDirective implements AfterViewInit {
  
  constructor(private el: ElementRef) {}
  
  ngAfterViewInit() {
   
    const element = this.el.nativeElement;
    
   
    element.setAttribute('autocomplete', 'off');
    
   
    // console.log('Directive applied to:', element);
    // console.log('autocomplete set to:', element.getAttribute('autocomplete'));
  }
}