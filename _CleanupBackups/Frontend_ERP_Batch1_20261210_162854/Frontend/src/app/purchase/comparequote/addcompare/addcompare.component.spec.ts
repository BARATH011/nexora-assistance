import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddcompareComponent } from './addcompare.component';

describe('AddcompareComponent', () => {
  let component: AddcompareComponent;
  let fixture: ComponentFixture<AddcompareComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddcompareComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AddcompareComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
