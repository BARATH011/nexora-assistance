import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BatchesSetupComponent } from './batches-setup.component';

describe('BatchesSetupComponent', () => {
  let component: BatchesSetupComponent;
  let fixture: ComponentFixture<BatchesSetupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BatchesSetupComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(BatchesSetupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
