import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BankingReconcileComponent } from './banking-reconcile.component';

describe('BankingReconcileComponent', () => {
  let component: BankingReconcileComponent;
  let fixture: ComponentFixture<BankingReconcileComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BankingReconcileComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BankingReconcileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
