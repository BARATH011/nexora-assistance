import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindpartnerComponent } from './findpartner.component';

describe('FindpartnerComponent', () => {
  let component: FindpartnerComponent;
  let fixture: ComponentFixture<FindpartnerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindpartnerComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(FindpartnerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
