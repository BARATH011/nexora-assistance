import { ComponentFixture, TestBed } from '@angular/core/testing';

import { UomgroupComponent } from './uomgroup.component';

describe('UomgroupComponent', () => {
  let component: UomgroupComponent;
  let fixture: ComponentFixture<UomgroupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UomgroupComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(UomgroupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
