import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddjournalComponent } from './addjournal.component';

describe('AddjournalComponent', () => {
  let component: AddjournalComponent;
  let fixture: ComponentFixture<AddjournalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddjournalComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AddjournalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
