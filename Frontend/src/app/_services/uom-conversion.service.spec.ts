import { TestBed } from '@angular/core/testing';

import { UomConversionService } from './uom-conversion.service';

describe('UomConversionService', () => {
  let service: UomConversionService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(UomConversionService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
