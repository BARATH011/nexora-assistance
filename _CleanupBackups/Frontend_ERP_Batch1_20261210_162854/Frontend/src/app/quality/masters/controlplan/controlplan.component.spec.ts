import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ControlplanComponent } from './controlplan.component';

describe('ControlplanComponent', () => {
  let component: ControlplanComponent;
  let fixture: ComponentFixture<ControlplanComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ControlplanComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ControlplanComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
