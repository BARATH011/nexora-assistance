import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewEngineerAllocationComponent } from './view-engineer-allocation.component';

describe('ViewEngineerAllocationComponent', () => {
  let component: ViewEngineerAllocationComponent;
  let fixture: ComponentFixture<ViewEngineerAllocationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewEngineerAllocationComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewEngineerAllocationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
