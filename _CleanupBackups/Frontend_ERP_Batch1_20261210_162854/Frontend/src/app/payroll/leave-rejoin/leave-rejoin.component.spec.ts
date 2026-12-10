import { ComponentFixture, TestBed } from '@angular/core/testing';

import { LeaveRejoinComponent } from './leave-rejoin.component';

describe('LeaveRejoinComponent', () => {
  let component: LeaveRejoinComponent;
  let fixture: ComponentFixture<LeaveRejoinComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LeaveRejoinComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(LeaveRejoinComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
