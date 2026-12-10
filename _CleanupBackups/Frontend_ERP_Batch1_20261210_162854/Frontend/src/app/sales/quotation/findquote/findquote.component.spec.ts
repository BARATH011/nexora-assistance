import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindquoteComponent } from './findquote.component';

describe('FindquoteComponent', () => {
  let component: FindquoteComponent;
  let fixture: ComponentFixture<FindquoteComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindquoteComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(FindquoteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
