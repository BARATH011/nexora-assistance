import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FindrequestComponent } from './findrequest.component';

describe('FindrequestComponent', () => {
  let component: FindrequestComponent;
  let fixture: ComponentFixture<FindrequestComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FindrequestComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(FindrequestComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
