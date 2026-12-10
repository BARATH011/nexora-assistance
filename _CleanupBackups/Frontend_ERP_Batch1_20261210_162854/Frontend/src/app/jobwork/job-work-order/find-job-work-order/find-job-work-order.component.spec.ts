import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindJobWorkOrderComponent } from './find-job-work-order.component';

describe('FindJobWorkOrderComponent', () => {
  let component: FindJobWorkOrderComponent;
  let fixture: ComponentFixture<FindJobWorkOrderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindJobWorkOrderComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindJobWorkOrderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
