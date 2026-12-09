import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewCustomerOpeningComponent } from './view-customer-opening.component';

describe('ViewCustomerOpeningComponent', () => {
  let component: ViewCustomerOpeningComponent;
  let fixture: ComponentFixture<ViewCustomerOpeningComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewCustomerOpeningComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewCustomerOpeningComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
