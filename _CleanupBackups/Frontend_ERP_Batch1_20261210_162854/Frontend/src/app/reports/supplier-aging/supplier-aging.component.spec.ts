import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SupplierAgingComponent } from './supplier-aging.component';

describe('SupplierAgingComponent', () => {
  let component: SupplierAgingComponent;
  let fixture: ComponentFixture<SupplierAgingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SupplierAgingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SupplierAgingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
