import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddJobWorkInvoiceComponent } from './add-job-work-invoice.component';

describe('AddJobWorkInvoiceComponent', () => {
  let component: AddJobWorkInvoiceComponent;
  let fixture: ComponentFixture<AddJobWorkInvoiceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddJobWorkInvoiceComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddJobWorkInvoiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
