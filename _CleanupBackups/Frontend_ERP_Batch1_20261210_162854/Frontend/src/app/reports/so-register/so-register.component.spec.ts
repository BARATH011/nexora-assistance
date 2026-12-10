import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SoRegisterComponent } from './so-register.component';

describe('SoRegisterComponent', () => {
  let component: SoRegisterComponent;
  let fixture: ComponentFixture<SoRegisterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SoRegisterComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SoRegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
