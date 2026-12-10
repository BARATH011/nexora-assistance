import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ComparequoteComponent } from './comparequote.component';

describe('ComparequoteComponent', () => {
  let component: ComparequoteComponent;
  let fixture: ComponentFixture<ComparequoteComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ComparequoteComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ComparequoteComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
