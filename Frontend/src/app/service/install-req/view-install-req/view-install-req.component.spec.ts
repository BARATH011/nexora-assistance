import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewInstallReqComponent } from './view-install-req.component';

describe('ViewInstallReqComponent', () => {
  let component: ViewInstallReqComponent;
  let fixture: ComponentFixture<ViewInstallReqComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewInstallReqComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewInstallReqComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
