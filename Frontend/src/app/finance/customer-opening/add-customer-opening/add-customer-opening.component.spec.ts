import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddCustomerOpeningComponent } from './add-customer-opening.component';

describe('AddCustomerOpeningComponent', () => {
  let component: AddCustomerOpeningComponent;
  let fixture: ComponentFixture<AddCustomerOpeningComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddCustomerOpeningComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddCustomerOpeningComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
