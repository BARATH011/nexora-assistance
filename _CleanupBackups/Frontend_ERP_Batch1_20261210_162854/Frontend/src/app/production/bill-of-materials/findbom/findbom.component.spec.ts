import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindbomComponent } from './findbom.component';

describe('FindbomComponent', () => {
  let component: FindbomComponent;
  let fixture: ComponentFixture<FindbomComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindbomComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindbomComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
