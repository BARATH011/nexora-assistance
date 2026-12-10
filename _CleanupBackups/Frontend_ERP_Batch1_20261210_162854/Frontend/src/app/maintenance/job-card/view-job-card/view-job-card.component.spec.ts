import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewJobCardComponent } from './view-job-card.component';

describe('ViewJobCardComponent', () => {
  let component: ViewJobCardComponent;
  let fixture: ComponentFixture<ViewJobCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewJobCardComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewJobCardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
