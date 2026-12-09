import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddServiceCompletionComponent } from './add-service-completion.component';

describe('AddServiceCompletionComponent', () => {
  let component: AddServiceCompletionComponent;
  let fixture: ComponentFixture<AddServiceCompletionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddServiceCompletionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddServiceCompletionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
