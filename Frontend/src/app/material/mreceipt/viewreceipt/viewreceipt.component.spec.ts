import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewreceiptComponent } from './viewreceipt.component';

describe('ViewreceiptComponent', () => {
  let component: ViewreceiptComponent;
  let fixture: ComponentFixture<ViewreceiptComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewreceiptComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ViewreceiptComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
