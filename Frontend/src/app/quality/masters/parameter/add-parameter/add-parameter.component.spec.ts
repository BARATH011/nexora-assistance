import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddParameterComponent } from './add-parameter.component';

describe('AddParameterComponent', () => {
  let component: AddParameterComponent;
  let fixture: ComponentFixture<AddParameterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddParameterComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddParameterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
