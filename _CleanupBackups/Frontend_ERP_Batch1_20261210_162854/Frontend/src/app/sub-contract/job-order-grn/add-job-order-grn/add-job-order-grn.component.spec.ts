import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddJobOrderGrnComponent } from './add-job-order-grn.component';

describe('AddJobOrderGrnComponent', () => {
  let component: AddJobOrderGrnComponent;
  let fixture: ComponentFixture<AddJobOrderGrnComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddJobOrderGrnComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddJobOrderGrnComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
