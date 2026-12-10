import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewTrankerFuelComponent } from './view-tranker-fuel.component';

describe('ViewTrankerFuelComponent', () => {
  let component: ViewTrankerFuelComponent;
  let fixture: ComponentFixture<ViewTrankerFuelComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewTrankerFuelComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewTrankerFuelComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
