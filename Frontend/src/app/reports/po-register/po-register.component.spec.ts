import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PoRegisterComponent } from './po-register.component';

describe('PoRegisterComponent', () => {
  let component: PoRegisterComponent;
  let fixture: ComponentFixture<PoRegisterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PoRegisterComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(PoRegisterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
