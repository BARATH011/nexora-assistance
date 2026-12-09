import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindbppComponent } from './findbpp.component';

describe('FindbppComponent', () => {
  let component: FindbppComponent;
  let fixture: ComponentFixture<FindbppComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindbppComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(FindbppComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
