import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindAmcComponent } from './find-amc.component';

describe('FindAmcComponent', () => {
  let component: FindAmcComponent;
  let fixture: ComponentFixture<FindAmcComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindAmcComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindAmcComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
