import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindTechspecComponent } from './find-techspec.component';

describe('FindTechspecComponent', () => {
  let component: FindTechspecComponent;
  let fixture: ComponentFixture<FindTechspecComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindTechspecComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindTechspecComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
