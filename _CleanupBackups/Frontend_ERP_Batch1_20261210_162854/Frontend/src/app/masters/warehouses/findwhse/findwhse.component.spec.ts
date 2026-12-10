import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindwhseComponent } from './findwhse.component';

describe('FindwhseComponent', () => {
  let component: FindwhseComponent;
  let fixture: ComponentFixture<FindwhseComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindwhseComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(FindwhseComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
