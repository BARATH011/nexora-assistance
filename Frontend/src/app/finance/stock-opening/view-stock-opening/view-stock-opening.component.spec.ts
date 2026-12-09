import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewStockOpeningComponent } from './view-stock-opening.component';

describe('ViewStockOpeningComponent', () => {
  let component: ViewStockOpeningComponent;
  let fixture: ComponentFixture<ViewStockOpeningComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewStockOpeningComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewStockOpeningComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
