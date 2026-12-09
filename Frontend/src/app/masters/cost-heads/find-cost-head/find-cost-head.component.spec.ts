import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindCostHeadComponent } from './find-cost-head.component';

describe('FindCostHeadComponent', () => {
  let component: FindCostHeadComponent;
  let fixture: ComponentFixture<FindCostHeadComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindCostHeadComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindCostHeadComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
