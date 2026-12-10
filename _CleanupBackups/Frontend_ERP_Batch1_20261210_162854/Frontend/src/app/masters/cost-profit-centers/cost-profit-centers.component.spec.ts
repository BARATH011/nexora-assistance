import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CostProfitCentersComponent } from './cost-profit-centers.component';

describe('CostProfitCentersComponent', () => {
  let component: CostProfitCentersComponent;
  let fixture: ComponentFixture<CostProfitCentersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CostProfitCentersComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CostProfitCentersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
