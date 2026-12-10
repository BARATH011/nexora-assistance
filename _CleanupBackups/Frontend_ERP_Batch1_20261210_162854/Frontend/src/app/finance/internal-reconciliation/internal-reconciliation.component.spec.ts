import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InternalReconciliationComponent } from './internal-reconciliation.component';

describe('InternalReconciliationComponent', () => {
  let component: InternalReconciliationComponent;
  let fixture: ComponentFixture<InternalReconciliationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InternalReconciliationComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InternalReconciliationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
