import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddReconciliationComponent } from './add-reconciliation.component';

describe('AddReconciliationComponent', () => {
  let component: AddReconciliationComponent;
  let fixture: ComponentFixture<AddReconciliationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddReconciliationComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddReconciliationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
