import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindtoolsComponent } from './findtools.component';

describe('FindtoolsComponent', () => {
  let component: FindtoolsComponent;
  let fixture: ComponentFixture<FindtoolsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindtoolsComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindtoolsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
