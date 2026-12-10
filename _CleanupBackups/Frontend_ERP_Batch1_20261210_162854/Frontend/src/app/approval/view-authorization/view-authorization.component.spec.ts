import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewAuthorizationComponent } from './view-authorization.component';

describe('ViewAuthorizationComponent', () => {
  let component: ViewAuthorizationComponent;
  let fixture: ComponentFixture<ViewAuthorizationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewAuthorizationComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewAuthorizationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
