import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EngineerAllocationComponent } from './engineer-allocation.component';

describe('EngineerAllocationComponent', () => {
  let component: EngineerAllocationComponent;
  let fixture: ComponentFixture<EngineerAllocationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EngineerAllocationComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(EngineerAllocationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
