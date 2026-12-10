import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddcostcenterComponent } from './addcostcenter.component';

describe('AddcostcenterComponent', () => {
  let component: AddcostcenterComponent;
  let fixture: ComponentFixture<AddcostcenterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddcostcenterComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AddcostcenterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
