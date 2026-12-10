import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddtaxgroupComponent } from './addtaxgroup.component';

describe('AddtaxgroupComponent', () => {
  let component: AddtaxgroupComponent;
  let fixture: ComponentFixture<AddtaxgroupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddtaxgroupComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AddtaxgroupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
