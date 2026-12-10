import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddAssetgroupComponent } from './add-assetgroup.component';

describe('AddAssetgroupComponent', () => {
  let component: AddAssetgroupComponent;
  let fixture: ComponentFixture<AddAssetgroupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddAssetgroupComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(AddAssetgroupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
