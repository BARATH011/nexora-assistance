import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MreceiptComponent } from './mreceipt.component';

describe('MreceiptComponent', () => {
  let component: MreceiptComponent;
  let fixture: ComponentFixture<MreceiptComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MreceiptComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(MreceiptComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
