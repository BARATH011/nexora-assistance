import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ServiceCompletionComponent } from './service-completion.component';

describe('ServiceCompletionComponent', () => {
  let component: ServiceCompletionComponent;
  let fixture: ComponentFixture<ServiceCompletionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ServiceCompletionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ServiceCompletionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
