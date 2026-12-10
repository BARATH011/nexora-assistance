import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewBpOpeningComponent } from './view-bp-opening.component';

describe('ViewBpOpeningComponent', () => {
  let component: ViewBpOpeningComponent;
  let fixture: ComponentFixture<ViewBpOpeningComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewBpOpeningComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewBpOpeningComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
