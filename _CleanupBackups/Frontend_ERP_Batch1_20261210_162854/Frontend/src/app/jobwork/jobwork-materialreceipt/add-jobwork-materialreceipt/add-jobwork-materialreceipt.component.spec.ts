import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddJobworkMaterialreceiptComponent } from './add-jobwork-materialreceipt.component';

describe('AddJobworkMaterialreceiptComponent', () => {
  let component: AddJobworkMaterialreceiptComponent;
  let fixture: ComponentFixture<AddJobworkMaterialreceiptComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddJobworkMaterialreceiptComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddJobworkMaterialreceiptComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
