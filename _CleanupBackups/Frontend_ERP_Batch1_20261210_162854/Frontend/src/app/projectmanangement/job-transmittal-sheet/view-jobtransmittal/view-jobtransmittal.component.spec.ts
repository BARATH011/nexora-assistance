import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewJobtransmittalComponent } from './view-jobtransmittal.component';

describe('ViewJobtransmittalComponent', () => {
  let component: ViewJobtransmittalComponent;
  let fixture: ComponentFixture<ViewJobtransmittalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewJobtransmittalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewJobtransmittalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
