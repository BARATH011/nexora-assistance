import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindServiceExecutionComponent } from './find-service-execution.component';

describe('FindServiceExecutionComponent', () => {
  let component: FindServiceExecutionComponent;
  let fixture: ComponentFixture<FindServiceExecutionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindServiceExecutionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindServiceExecutionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
