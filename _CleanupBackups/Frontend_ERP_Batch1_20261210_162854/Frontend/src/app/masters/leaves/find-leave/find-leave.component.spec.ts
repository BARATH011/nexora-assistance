import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindLeaveComponent } from './find-leave.component';

describe('FindLeaveComponent', () => {
  let component: FindLeaveComponent;
  let fixture: ComponentFixture<FindLeaveComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindLeaveComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindLeaveComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
