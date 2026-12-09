import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewcreditComponent } from './viewcredit.component';

describe('ViewcreditComponent', () => {
  let component: ViewcreditComponent;
  let fixture: ComponentFixture<ViewcreditComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewcreditComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ViewcreditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
