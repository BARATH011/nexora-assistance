import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ShowroomSourceWiseCombinedComponent } from './showroom-source-wise-combined.component';

describe('ShowroomSourceWiseCombinedComponent', () => {
  let component: ShowroomSourceWiseCombinedComponent;
  let fixture: ComponentFixture<ShowroomSourceWiseCombinedComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShowroomSourceWiseCombinedComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ShowroomSourceWiseCombinedComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
