import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindcostcenterComponent } from './findcostcenter.component';

describe('FindcostcenterComponent', () => {
  let component: FindcostcenterComponent;
  let fixture: ComponentFixture<FindcostcenterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindcostcenterComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(FindcostcenterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
