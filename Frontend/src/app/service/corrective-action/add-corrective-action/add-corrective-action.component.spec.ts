import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddCorrectiveActionComponent } from './add-corrective-action.component';

describe('AddCorrectiveActionComponent', () => {
  let component: AddCorrectiveActionComponent;
  let fixture: ComponentFixture<AddCorrectiveActionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddCorrectiveActionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddCorrectiveActionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
