import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindEngineerAllocationComponent } from './find-engineer-allocation.component';

describe('FindEngineerAllocationComponent', () => {
  let component: FindEngineerAllocationComponent;
  let fixture: ComponentFixture<FindEngineerAllocationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindEngineerAllocationComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindEngineerAllocationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
