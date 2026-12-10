import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TankerFuelTransferComponent } from './tanker-fuel-transfer.component';

describe('TankerFuelTransferComponent', () => {
  let component: TankerFuelTransferComponent;
  let fixture: ComponentFixture<TankerFuelTransferComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TankerFuelTransferComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(TankerFuelTransferComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
