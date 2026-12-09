import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddRejectionComponent } from './add-rejection.component';

describe('AddRejectionComponent', () => {
  let component: AddRejectionComponent;
  let fixture: ComponentFixture<AddRejectionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddRejectionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddRejectionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
