import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SerialnoSetupComponent } from './serialno-setup.component';

describe('SerialnoSetupComponent', () => {
  let component: SerialnoSetupComponent;
  let fixture: ComponentFixture<SerialnoSetupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SerialnoSetupComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SerialnoSetupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
