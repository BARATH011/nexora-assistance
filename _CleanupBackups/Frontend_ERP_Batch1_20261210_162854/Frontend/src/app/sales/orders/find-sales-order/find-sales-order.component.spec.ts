import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindSalesOrderComponent } from './find-sales-order.component';

describe('FindSalesOrderComponent', () => {
  let component: FindSalesOrderComponent;
  let fixture: ComponentFixture<FindSalesOrderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindSalesOrderComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindSalesOrderComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
