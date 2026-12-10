import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AdditemgroupComponent } from './additemgroup.component';

describe('AdditemgroupComponent', () => {
  let component: AdditemgroupComponent;
  let fixture: ComponentFixture<AdditemgroupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdditemgroupComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AdditemgroupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
