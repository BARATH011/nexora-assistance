import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindInstallReqComponent } from './find-install-req.component';

describe('FindInstallReqComponent', () => {
  let component: FindInstallReqComponent;
  let fixture: ComponentFixture<FindInstallReqComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindInstallReqComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindInstallReqComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
