import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListbranchComponent } from './listbranch.component';

describe('ListbranchComponent', () => {
  let component: ListbranchComponent;
  let fixture: ComponentFixture<ListbranchComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListbranchComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ListbranchComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
