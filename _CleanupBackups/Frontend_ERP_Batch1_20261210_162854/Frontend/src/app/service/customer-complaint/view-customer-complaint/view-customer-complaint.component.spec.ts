import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewCustomerComplaintComponent } from './view-customer-complaint.component';

describe('ViewCustomerComplaintComponent', () => {
  let component: ViewCustomerComplaintComponent;
  let fixture: ComponentFixture<ViewCustomerComplaintComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewCustomerComplaintComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewCustomerComplaintComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
