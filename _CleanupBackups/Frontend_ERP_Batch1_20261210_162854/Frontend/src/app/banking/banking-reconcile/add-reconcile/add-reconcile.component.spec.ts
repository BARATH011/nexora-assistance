import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddReconcileComponent } from './add-reconcile.component';

describe('AddReconcileComponent', () => {
  let component: AddReconcileComponent;
  let fixture: ComponentFixture<AddReconcileComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddReconcileComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddReconcileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
