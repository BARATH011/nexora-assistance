import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindindentComponent } from './findindent.component';

describe('FindindentComponent', () => {
  let component: FindindentComponent;
  let fixture: ComponentFixture<FindindentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindindentComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(FindindentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
