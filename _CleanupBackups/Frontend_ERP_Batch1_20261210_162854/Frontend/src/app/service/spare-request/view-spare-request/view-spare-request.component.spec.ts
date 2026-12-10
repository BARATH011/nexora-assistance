import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewSpareRequestComponent } from './view-spare-request.component';

describe('ViewSpareRequestComponent', () => {
  let component: ViewSpareRequestComponent;
  let fixture: ComponentFixture<ViewSpareRequestComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewSpareRequestComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewSpareRequestComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
