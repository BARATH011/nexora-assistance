import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewFueldistributionComponent } from './view-fueldistribution.component';

describe('ViewFueldistributionComponent', () => {
  let component: ViewFueldistributionComponent;
  let fixture: ComponentFixture<ViewFueldistributionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewFueldistributionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewFueldistributionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
