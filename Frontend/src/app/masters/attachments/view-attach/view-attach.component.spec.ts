import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewAttachComponent } from './view-attach.component';

describe('ViewAttachComponent', () => {
  let component: ViewAttachComponent;
  let fixture: ComponentFixture<ViewAttachComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewAttachComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ViewAttachComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
