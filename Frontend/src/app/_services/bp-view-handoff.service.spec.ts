import { TestBed } from '@angular/core/testing';

import { BpViewHandoffService } from './bp-view-handoff.service';

describe('BpViewHandoffService', () => {
  let service: BpViewHandoffService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(BpViewHandoffService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
