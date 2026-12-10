import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindMplanComponent } from './find-mplan.component';

describe('FindMplanComponent', () => {
  let component: FindMplanComponent;
  let fixture: ComponentFixture<FindMplanComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindMplanComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindMplanComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
