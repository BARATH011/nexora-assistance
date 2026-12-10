import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindCostProfitCenterComponent } from './find-cost-profit-center.component';

describe('FindCostProfitCenterComponent', () => {
  let component: FindCostProfitCenterComponent;
  let fixture: ComponentFixture<FindCostProfitCenterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindCostProfitCenterComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindCostProfitCenterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
