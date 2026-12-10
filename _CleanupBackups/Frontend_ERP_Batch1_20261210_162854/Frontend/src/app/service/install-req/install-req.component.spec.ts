import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InstallReqComponent } from './install-req.component';

describe('InstallReqComponent', () => {
  let component: InstallReqComponent;
  let fixture: ComponentFixture<InstallReqComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InstallReqComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InstallReqComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
