import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddSubGroup2Component } from './add-sub-group-2.component';

describe('AddSubGroup2Component', () => {
  let component: AddSubGroup2Component;
  let fixture: ComponentFixture<AddSubGroup2Component>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddSubGroup2Component]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddSubGroup2Component);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
