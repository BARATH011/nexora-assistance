import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddJobestimateComponent } from './add-jobestimate.component';

describe('AddJobestimateComponent', () => {
  let component: AddJobestimateComponent;
  let fixture: ComponentFixture<AddJobestimateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddJobestimateComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddJobestimateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
