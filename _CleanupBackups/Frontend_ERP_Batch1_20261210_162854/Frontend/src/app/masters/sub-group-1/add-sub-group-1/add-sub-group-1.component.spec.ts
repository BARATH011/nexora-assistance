import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddSubGroup1Component } from './add-sub-group-1.component';

describe('AddSubGroup1Component', () => {
  let component: AddSubGroup1Component;
  let fixture: ComponentFixture<AddSubGroup1Component>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddSubGroup1Component]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddSubGroup1Component);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
