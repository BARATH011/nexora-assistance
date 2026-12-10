import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindActivityComponent } from './find-activity.component';

describe('FindActivityComponent', () => {
  let component: FindActivityComponent;
  let fixture: ComponentFixture<FindActivityComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindActivityComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindActivityComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
