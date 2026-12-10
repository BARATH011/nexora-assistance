import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TermreasonsComponent } from './termreasons.component';

describe('TermreasonsComponent', () => {
  let component: TermreasonsComponent;
  let fixture: ComponentFixture<TermreasonsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TermreasonsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(TermreasonsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
