import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewServiceExecutionComponent } from './view-service-execution.component';

describe('ViewServiceExecutionComponent', () => {
  let component: ViewServiceExecutionComponent;
  let fixture: ComponentFixture<ViewServiceExecutionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewServiceExecutionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewServiceExecutionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
