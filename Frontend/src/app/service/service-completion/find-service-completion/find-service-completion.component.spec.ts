import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindServiceCompletionComponent } from './find-service-completion.component';

describe('FindServiceCompletionComponent', () => {
  let component: FindServiceCompletionComponent;
  let fixture: ComponentFixture<FindServiceCompletionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindServiceCompletionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindServiceCompletionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
