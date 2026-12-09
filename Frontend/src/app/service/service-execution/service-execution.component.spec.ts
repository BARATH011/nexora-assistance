import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ServiceExecutionComponent } from './service-execution.component';

describe('ServiceExecutionComponent', () => {
  let component: ServiceExecutionComponent;
  let fixture: ComponentFixture<ServiceExecutionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ServiceExecutionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ServiceExecutionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
