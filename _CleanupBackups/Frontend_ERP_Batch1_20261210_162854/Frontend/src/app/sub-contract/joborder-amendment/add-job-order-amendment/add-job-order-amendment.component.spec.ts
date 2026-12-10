import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddJobOrderAmendmentComponent } from './add-job-order-amendment.component';

describe('AddJobOrderAmendmentComponent', () => {
  let component: AddJobOrderAmendmentComponent;
  let fixture: ComponentFixture<AddJobOrderAmendmentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddJobOrderAmendmentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddJobOrderAmendmentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
