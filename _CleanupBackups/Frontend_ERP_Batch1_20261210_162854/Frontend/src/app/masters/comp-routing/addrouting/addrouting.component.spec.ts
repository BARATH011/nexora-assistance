import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddroutingComponent } from './addrouting.component';

describe('AddroutingComponent', () => {
  let component: AddroutingComponent;
  let fixture: ComponentFixture<AddroutingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddroutingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddroutingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
