import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindPmsComponent } from './find-pms.component';

describe('FindPmsComponent', () => {
  let component: FindPmsComponent;
  let fixture: ComponentFixture<FindPmsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindPmsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindPmsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
