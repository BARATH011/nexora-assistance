import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddJobOrderDcComponent } from './add-job-order-dc.component';

describe('AddJobOrderDcComponent', () => {
  let component: AddJobOrderDcComponent;
  let fixture: ComponentFixture<AddJobOrderDcComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddJobOrderDcComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddJobOrderDcComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
