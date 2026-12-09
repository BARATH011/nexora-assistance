import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DistributionRulesComponent } from './distribution-rules.component';

describe('DistributionRulesComponent', () => {
  let component: DistributionRulesComponent;
  let fixture: ComponentFixture<DistributionRulesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DistributionRulesComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(DistributionRulesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
