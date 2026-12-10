import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CrmActivityComponent } from './crm-activity.component';

describe('CrmActivityComponent', () => {
  let component: CrmActivityComponent;
  let fixture: ComponentFixture<CrmActivityComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CrmActivityComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CrmActivityComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
