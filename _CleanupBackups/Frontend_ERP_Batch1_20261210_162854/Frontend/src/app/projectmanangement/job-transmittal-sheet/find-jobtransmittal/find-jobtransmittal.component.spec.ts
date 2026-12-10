import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindJobtransmittalComponent } from './find-jobtransmittal.component';

describe('FindJobtransmittalComponent', () => {
  let component: FindJobtransmittalComponent;
  let fixture: ComponentFixture<FindJobtransmittalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindJobtransmittalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindJobtransmittalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
