import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewServiceFeedbackComponent } from './view-service-feedback.component';

describe('ViewServiceFeedbackComponent', () => {
  let component: ViewServiceFeedbackComponent;
  let fixture: ComponentFixture<ViewServiceFeedbackComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewServiceFeedbackComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewServiceFeedbackComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
