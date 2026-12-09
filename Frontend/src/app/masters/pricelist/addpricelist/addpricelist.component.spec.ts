import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddpricelistComponent } from './addpricelist.component';

describe('AddpricelistComponent', () => {
  let component: AddpricelistComponent;
  let fixture: ComponentFixture<AddpricelistComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddpricelistComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AddpricelistComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
