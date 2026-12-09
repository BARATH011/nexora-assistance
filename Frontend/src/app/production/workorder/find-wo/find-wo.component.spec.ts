import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindWoComponent } from './find-wo.component';

describe('FindWoComponent', () => {
  let component: FindWoComponent;
  let fixture: ComponentFixture<FindWoComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindWoComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindWoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
