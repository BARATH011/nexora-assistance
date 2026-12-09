import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BatchesSelectionComponent } from './batches-selection.component';

describe('BatchesSelectionComponent', () => {
  let component: BatchesSelectionComponent;
  let fixture: ComponentFixture<BatchesSelectionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BatchesSelectionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BatchesSelectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
