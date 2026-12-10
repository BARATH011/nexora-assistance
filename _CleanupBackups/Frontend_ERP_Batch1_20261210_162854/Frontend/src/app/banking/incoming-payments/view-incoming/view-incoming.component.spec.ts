import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewIncomingComponent } from './view-incoming.component';

describe('ViewIncomingComponent', () => {
  let component: ViewIncomingComponent;
  let fixture: ComponentFixture<ViewIncomingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewIncomingComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ViewIncomingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
