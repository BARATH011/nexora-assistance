import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindCustomerComplaintComponent } from './find-customer-complaint.component';

describe('FindCustomerComplaintComponent', () => {
  let component: FindCustomerComplaintComponent;
  let fixture: ComponentFixture<FindCustomerComplaintComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindCustomerComplaintComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindCustomerComplaintComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
