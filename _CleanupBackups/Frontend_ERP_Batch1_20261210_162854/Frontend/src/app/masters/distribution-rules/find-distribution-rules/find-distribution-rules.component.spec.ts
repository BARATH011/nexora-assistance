import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindDistributionRulesComponent } from './find-distribution-rules.component';

describe('FindDistributionRulesComponent', () => {
  let component: FindDistributionRulesComponent;
  let fixture: ComponentFixture<FindDistributionRulesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindDistributionRulesComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindDistributionRulesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
