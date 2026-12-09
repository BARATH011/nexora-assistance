import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewPmsComponent } from './view-pms.component';

describe('ViewPmsComponent', () => {
  let component: ViewPmsComponent;
  let fixture: ComponentFixture<ViewPmsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewPmsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewPmsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
