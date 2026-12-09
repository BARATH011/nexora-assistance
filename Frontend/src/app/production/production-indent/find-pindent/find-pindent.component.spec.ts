import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindPindentComponent } from './find-pindent.component';

describe('FindPindentComponent', () => {
  let component: FindPindentComponent;
  let fixture: ComponentFixture<FindPindentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindPindentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FindPindentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
