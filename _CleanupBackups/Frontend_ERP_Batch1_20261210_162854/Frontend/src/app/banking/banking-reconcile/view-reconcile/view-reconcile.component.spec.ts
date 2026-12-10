import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewReconcileComponent } from './view-reconcile.component';

describe('ViewReconcileComponent', () => {
  let component: ViewReconcileComponent;
  let fixture: ComponentFixture<ViewReconcileComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewReconcileComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewReconcileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
