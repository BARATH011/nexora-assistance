import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewJobWorkOrderComponent } from './view-job-work-order.component';

describe('ViewJobWorkOrderComponent', () => {
  let component: ViewJobWorkOrderComponent;
  let fixture: ComponentFixture<ViewJobWorkOrderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewJobWorkOrderComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewJobWorkOrderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
