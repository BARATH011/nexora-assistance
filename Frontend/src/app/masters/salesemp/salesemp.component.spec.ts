import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SalesempComponent } from './salesemp.component';

describe('SalesempComponent', () => {
  let component: SalesempComponent;
  let fixture: ComponentFixture<SalesempComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SalesempComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SalesempComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
