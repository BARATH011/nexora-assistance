import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BpContactpersonComponent } from './bp-contactperson.component';

describe('BpContactpersonComponent', () => {
  let component: BpContactpersonComponent;
  let fixture: ComponentFixture<BpContactpersonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BpContactpersonComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(BpContactpersonComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
