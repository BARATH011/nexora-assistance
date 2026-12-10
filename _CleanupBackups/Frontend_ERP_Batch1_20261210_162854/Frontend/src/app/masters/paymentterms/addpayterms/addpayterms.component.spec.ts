import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddpaytermsComponent } from './addpayterms.component';

describe('AddpaytermsComponent', () => {
  let component: AddpaytermsComponent;
  let fixture: ComponentFixture<AddpaytermsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddpaytermsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AddpaytermsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
