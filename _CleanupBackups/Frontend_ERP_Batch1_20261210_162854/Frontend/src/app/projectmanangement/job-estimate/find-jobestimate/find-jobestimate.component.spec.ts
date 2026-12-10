import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindJobestimateComponent } from './find-jobestimate.component';

describe('FindJobestimateComponent', () => {
  let component: FindJobestimateComponent;
  let fixture: ComponentFixture<FindJobestimateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindJobestimateComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindJobestimateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
