import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddSubGroup3Component } from './add-sub-group-3.component';

describe('AddSubGroup3Component', () => {
  let component: AddSubGroup3Component;
  let fixture: ComponentFixture<AddSubGroup3Component>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddSubGroup3Component]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddSubGroup3Component);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
