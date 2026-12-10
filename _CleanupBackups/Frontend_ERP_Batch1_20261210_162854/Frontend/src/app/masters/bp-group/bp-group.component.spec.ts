import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BpGroupComponent } from './bp-group.component';

describe('BpGroupComponent', () => {
  let component: BpGroupComponent;
  let fixture: ComponentFixture<BpGroupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BpGroupComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(BpGroupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
