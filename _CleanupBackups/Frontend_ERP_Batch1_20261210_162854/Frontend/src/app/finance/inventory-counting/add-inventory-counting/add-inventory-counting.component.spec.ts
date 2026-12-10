import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddInventoryCountingComponent } from './add-inventory-counting.component';

describe('AddInventoryCountingComponent', () => {
  let component: AddInventoryCountingComponent;
  let fixture: ComponentFixture<AddInventoryCountingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddInventoryCountingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddInventoryCountingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
