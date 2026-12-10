import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CostHeadsComponent } from './cost-heads.component';

describe('CostHeadsComponent', () => {
  let component: CostHeadsComponent;
  let fixture: ComponentFixture<CostHeadsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CostHeadsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CostHeadsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
