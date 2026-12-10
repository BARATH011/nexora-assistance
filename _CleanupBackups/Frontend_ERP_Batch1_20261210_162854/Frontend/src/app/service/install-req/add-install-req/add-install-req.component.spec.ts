import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddInstallReqComponent } from './add-install-req.component';

describe('AddInstallReqComponent', () => {
  let component: AddInstallReqComponent;
  let fixture: ComponentFixture<AddInstallReqComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddInstallReqComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddInstallReqComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
