import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddpindentComponent } from './addpindent.component';

describe('AddpindentComponent', () => {
  let component: AddpindentComponent;
  let fixture: ComponentFixture<AddpindentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddpindentComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddpindentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
