import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ShippingtypesComponent } from './shippingtypes.component';

describe('ShippingtypesComponent', () => {
  let component: ShippingtypesComponent;
  let fixture: ComponentFixture<ShippingtypesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ShippingtypesComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ShippingtypesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
