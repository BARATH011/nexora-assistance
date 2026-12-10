import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindinvoiceComponent } from './findinvoice.component';

describe('FindinvoiceComponent', () => {
  let component: FindinvoiceComponent;
  let fixture: ComponentFixture<FindinvoiceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindinvoiceComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(FindinvoiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
