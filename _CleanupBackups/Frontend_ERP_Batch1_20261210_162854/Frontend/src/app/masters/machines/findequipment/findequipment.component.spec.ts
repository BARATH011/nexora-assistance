import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindequipmentComponent } from './findequipment.component';

describe('FindequipmentComponent', () => {
  let component: FindequipmentComponent;
  let fixture: ComponentFixture<FindequipmentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindequipmentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindequipmentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
