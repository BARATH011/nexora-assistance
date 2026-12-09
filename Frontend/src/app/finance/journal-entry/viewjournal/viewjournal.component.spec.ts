import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewjournalComponent } from './viewjournal.component';

describe('ViewjournalComponent', () => {
  let component: ViewjournalComponent;
  let fixture: ComponentFixture<ViewjournalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewjournalComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ViewjournalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
