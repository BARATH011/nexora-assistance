import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdduomgroupComponent } from './adduomgroup.component';

describe('AdduomgroupComponent', () => {
  let component: AdduomgroupComponent;
  let fixture: ComponentFixture<AdduomgroupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdduomgroupComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AdduomgroupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
