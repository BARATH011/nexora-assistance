import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddMobilizationComponent } from './add-mobilization.component';

describe('AddMobilizationComponent', () => {
  let component: AddMobilizationComponent;
  let fixture: ComponentFixture<AddMobilizationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddMobilizationComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddMobilizationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
