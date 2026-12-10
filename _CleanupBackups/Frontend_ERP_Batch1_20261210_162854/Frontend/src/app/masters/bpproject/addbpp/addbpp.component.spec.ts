import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddbppComponent } from './addbpp.component';

describe('AddbppComponent', () => {
  let component: AddbppComponent;
  let fixture: ComponentFixture<AddbppComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddbppComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AddbppComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
