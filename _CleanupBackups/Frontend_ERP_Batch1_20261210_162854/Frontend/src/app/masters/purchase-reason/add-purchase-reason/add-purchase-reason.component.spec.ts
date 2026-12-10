import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddPurchaseReasonComponent } from './add-purchase-reason.component';

describe('AddPurchaseReasonComponent', () => {
  let component: AddPurchaseReasonComponent;
  let fixture: ComponentFixture<AddPurchaseReasonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddPurchaseReasonComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddPurchaseReasonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
