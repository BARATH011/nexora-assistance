import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CostcentertypeComponent } from './costcentertype.component';

describe('CostcentertypeComponent', () => {
  let component: CostcentertypeComponent;
  let fixture: ComponentFixture<CostcentertypeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CostcentertypeComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(CostcentertypeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
