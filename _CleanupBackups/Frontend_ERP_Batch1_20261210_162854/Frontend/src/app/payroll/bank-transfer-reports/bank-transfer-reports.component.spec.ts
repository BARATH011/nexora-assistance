import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BankTransferReportsComponent } from './bank-transfer-reports.component';

describe('BankTransferReportsComponent', () => {
  let component: BankTransferReportsComponent;
  let fixture: ComponentFixture<BankTransferReportsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BankTransferReportsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BankTransferReportsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
