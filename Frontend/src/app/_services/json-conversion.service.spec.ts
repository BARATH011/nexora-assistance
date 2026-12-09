import { TestBed } from '@angular/core/testing';

import { JsonConversionService } from './json-conversion.service';

describe('JsonConversionService', () => {
  let service: JsonConversionService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(JsonConversionService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
