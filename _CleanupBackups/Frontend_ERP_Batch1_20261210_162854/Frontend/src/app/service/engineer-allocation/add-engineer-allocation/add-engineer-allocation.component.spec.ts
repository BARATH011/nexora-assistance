import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddEngineerAllocationComponent } from './add-engineer-allocation.component';

describe('AddEngineerAllocationComponent', () => {
  let component: AddEngineerAllocationComponent;
  let fixture: ComponentFixture<AddEngineerAllocationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddEngineerAllocationComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddEngineerAllocationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
