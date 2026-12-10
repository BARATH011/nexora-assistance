import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddServiceExecutionComponent } from './add-service-execution.component';

describe('AddServiceExecutionComponent', () => {
  let component: AddServiceExecutionComponent;
  let fixture: ComponentFixture<AddServiceExecutionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddServiceExecutionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddServiceExecutionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
