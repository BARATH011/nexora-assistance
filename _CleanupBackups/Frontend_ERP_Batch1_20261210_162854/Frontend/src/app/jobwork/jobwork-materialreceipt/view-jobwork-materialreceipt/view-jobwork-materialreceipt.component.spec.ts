import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewJobworkMaterialreceiptComponent } from './view-jobwork-materialreceipt.component';

describe('ViewJobworkMaterialreceiptComponent', () => {
  let component: ViewJobworkMaterialreceiptComponent;
  let fixture: ComponentFixture<ViewJobworkMaterialreceiptComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewJobworkMaterialreceiptComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewJobworkMaterialreceiptComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
