import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewtransferReqComponent } from './viewtransfer-req.component';

describe('ViewtransferReqComponent', () => {
  let component: ViewtransferReqComponent;
  let fixture: ComponentFixture<ViewtransferReqComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewtransferReqComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewtransferReqComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
