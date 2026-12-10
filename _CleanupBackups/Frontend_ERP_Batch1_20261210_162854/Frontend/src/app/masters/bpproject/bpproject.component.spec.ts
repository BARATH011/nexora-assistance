import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BpprojectComponent } from './bpproject.component';

describe('BpprojectComponent', () => {
  let component: BpprojectComponent;
  let fixture: ComponentFixture<BpprojectComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BpprojectComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(BpprojectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
