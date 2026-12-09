import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddDailyplanComponent } from './add-dailyplan.component';

describe('AddDailyplanComponent', () => {
  let component: AddDailyplanComponent;
  let fixture: ComponentFixture<AddDailyplanComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddDailyplanComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddDailyplanComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
