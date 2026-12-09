import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindJournalentryComponent } from './find-journalentry.component';

describe('FindJournalentryComponent', () => {
  let component: FindJournalentryComponent;
  let fixture: ComponentFixture<FindJournalentryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindJournalentryComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindJournalentryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
