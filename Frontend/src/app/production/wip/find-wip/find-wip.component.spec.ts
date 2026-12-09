import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindWipComponent } from './find-wip.component';

describe('FindWipComponent', () => {
  let component: FindWipComponent;
  let fixture: ComponentFixture<FindWipComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindWipComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindWipComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
