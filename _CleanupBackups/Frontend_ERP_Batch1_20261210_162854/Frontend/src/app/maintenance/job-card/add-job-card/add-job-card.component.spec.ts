import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddJobCardComponent } from './add-job-card.component';

describe('AddJobCardComponent', () => {
  let component: AddJobCardComponent;
  let fixture: ComponentFixture<AddJobCardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddJobCardComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddJobCardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
