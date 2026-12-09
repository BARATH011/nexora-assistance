import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SubGroup3Component } from './sub-group-3.component';

describe('SubGroup3Component', () => {
  let component: SubGroup3Component;
  let fixture: ComponentFixture<SubGroup3Component>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubGroup3Component]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SubGroup3Component);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
