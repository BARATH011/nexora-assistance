import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddcaComponent } from './addca.component';

describe('AddcaComponent', () => {
  let component: AddcaComponent;
  let fixture: ComponentFixture<AddcaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddcaComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AddcaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
