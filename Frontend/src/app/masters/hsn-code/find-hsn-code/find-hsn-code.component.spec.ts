import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindHsnCodeComponent } from './find-hsn-code.component';

describe('FindHsnCodeComponent', () => {
  let component: FindHsnCodeComponent;
  let fixture: ComponentFixture<FindHsnCodeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindHsnCodeComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindHsnCodeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
