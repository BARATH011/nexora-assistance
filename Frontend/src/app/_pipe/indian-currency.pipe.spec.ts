import { IndianCurrencyPipe } from './indian-currency.pipe';

describe('IndianCurrencyPipe', () => {
  it('create an instance', () => {
    const pipe = new IndianCurrencyPipe();
    expect(pipe).toBeTruthy();
  });

  it('should format numbers in Indian format', () => {
    const pipe = new IndianCurrencyPipe();
    expect(pipe.transform(622436.98)).toBe('6,22,436.98');
    expect(pipe.transform(559800000)).toBe('55,98,00,000.00');
    expect(pipe.transform(7500000)).toBe('75,00,000.00');
    expect(pipe.transform('2485128')).toBe('24,85,128.00');
    expect(pipe.transform(50000, 0, 0)).toBe('50,000');
  });
});
