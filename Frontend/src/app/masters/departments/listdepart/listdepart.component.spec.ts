import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ListdepartComponent } from './listdepart.component';

describe('ListdepartComponent', () => {
  let component: ListdepartComponent;
  let fixture: ComponentFixture<ListdepartComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListdepartComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ListdepartComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
