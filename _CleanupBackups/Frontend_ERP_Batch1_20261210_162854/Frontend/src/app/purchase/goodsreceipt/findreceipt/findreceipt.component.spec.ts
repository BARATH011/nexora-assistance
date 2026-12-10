import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindreceiptComponent } from './findreceipt.component';

describe('FindreceiptComponent', () => {
  let component: FindreceiptComponent;
  let fixture: ComponentFixture<FindreceiptComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindreceiptComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(FindreceiptComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
