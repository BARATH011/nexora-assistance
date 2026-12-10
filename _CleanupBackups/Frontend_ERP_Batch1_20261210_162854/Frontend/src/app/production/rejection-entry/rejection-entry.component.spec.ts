import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RejectionEntryComponent } from './rejection-entry.component';

describe('RejectionEntryComponent', () => {
  let component: RejectionEntryComponent;
  let fixture: ComponentFixture<RejectionEntryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RejectionEntryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RejectionEntryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
