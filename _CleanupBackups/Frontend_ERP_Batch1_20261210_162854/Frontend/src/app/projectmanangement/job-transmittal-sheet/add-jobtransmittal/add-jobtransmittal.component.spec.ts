import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddJobtransmittalComponent } from './add-jobtransmittal.component';

describe('AddJobtransmittalComponent', () => {
  let component: AddJobtransmittalComponent;
  let fixture: ComponentFixture<AddJobtransmittalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddJobtransmittalComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddJobtransmittalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
