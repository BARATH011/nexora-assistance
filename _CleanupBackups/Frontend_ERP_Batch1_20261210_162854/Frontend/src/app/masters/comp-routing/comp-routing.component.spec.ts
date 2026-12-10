import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CompRoutingComponent } from './comp-routing.component';

describe('CompRoutingComponent', () => {
  let component: CompRoutingComponent;
  let fixture: ComponentFixture<CompRoutingComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompRoutingComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CompRoutingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
