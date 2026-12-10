import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewJobcostingComponent } from './view-jobcosting.component';

describe('ViewJobcostingComponent', () => {
  let component: ViewJobcostingComponent;
  let fixture: ComponentFixture<ViewJobcostingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewJobcostingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewJobcostingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
