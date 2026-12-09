import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindLeaveAppComponent } from './find-leave-app.component';

describe('FindLeaveAppComponent', () => {
  let component: FindLeaveAppComponent;
  let fixture: ComponentFixture<FindLeaveAppComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindLeaveAppComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindLeaveAppComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
