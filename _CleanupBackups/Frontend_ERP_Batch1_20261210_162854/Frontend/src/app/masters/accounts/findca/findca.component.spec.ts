import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindcaComponent } from './findca.component';

describe('FindcaComponent', () => {
  let component: FindcaComponent;
  let fixture: ComponentFixture<FindcaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindcaComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(FindcaComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
