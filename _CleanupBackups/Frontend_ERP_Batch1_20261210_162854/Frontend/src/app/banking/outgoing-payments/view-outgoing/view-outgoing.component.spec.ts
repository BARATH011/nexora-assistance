import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewOutgoingComponent } from './view-outgoing.component';

describe('ViewOutgoingComponent', () => {
  let component: ViewOutgoingComponent;
  let fixture: ComponentFixture<ViewOutgoingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewOutgoingComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ViewOutgoingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
