import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindDivisionComponent } from './find-division.component';

describe('FindDivisionComponent', () => {
  let component: FindDivisionComponent;
  let fixture: ComponentFixture<FindDivisionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindDivisionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindDivisionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
