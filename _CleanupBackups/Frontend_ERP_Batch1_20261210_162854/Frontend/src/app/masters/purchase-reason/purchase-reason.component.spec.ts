import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PurchaseReasonComponent } from './purchase-reason.component';

describe('PurchaseReasonComponent', () => {
  let component: PurchaseReasonComponent;
  let fixture: ComponentFixture<PurchaseReasonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PurchaseReasonComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PurchaseReasonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
