import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubGroup1Component } from './sub-group-1.component';

describe('SubGroup1Component', () => {
  let component: SubGroup1Component;
  let fixture: ComponentFixture<SubGroup1Component>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubGroup1Component]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubGroup1Component);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
