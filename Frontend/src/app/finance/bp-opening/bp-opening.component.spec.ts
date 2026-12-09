import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BpOpeningComponent } from './bp-opening.component';

describe('BpOpeningComponent', () => {
  let component: BpOpeningComponent;
  let fixture: ComponentFixture<BpOpeningComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BpOpeningComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BpOpeningComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
