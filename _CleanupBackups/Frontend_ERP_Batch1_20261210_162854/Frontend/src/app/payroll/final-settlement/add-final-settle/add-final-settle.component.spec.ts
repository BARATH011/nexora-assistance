import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddFinalSettleComponent } from './add-final-settle.component';

describe('AddFinalSettleComponent', () => {
  let component: AddFinalSettleComponent;
  let fixture: ComponentFixture<AddFinalSettleComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddFinalSettleComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddFinalSettleComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
