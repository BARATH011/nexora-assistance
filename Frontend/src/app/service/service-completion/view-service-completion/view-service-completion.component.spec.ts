import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewServiceCompletionComponent } from './view-service-completion.component';

describe('ViewServiceCompletionComponent', () => {
  let component: ViewServiceCompletionComponent;
  let fixture: ComponentFixture<ViewServiceCompletionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewServiceCompletionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewServiceCompletionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
