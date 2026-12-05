import { calculateFine } from './fine-calculator';

describe('calculateFine', () => {
  it('returns 0 for an on-time return (on or before dueDate)', () => {
    const dueDate = new Date('2026-12-10T00:00:00.000Z');
    const sameDayReturn = new Date('2026-12-10T18:30:00.000Z');
    const earlyReturn = new Date('2026-12-08T10:00:00.000Z');

    expect(calculateFine(dueDate, sameDayReturn, 2)).toBe(0);
    expect(calculateFine(dueDate, earlyReturn, 2)).toBe(0);
  });

  it('computes the daily fine accurately for a late return', () => {
    const dueDate = new Date('2026-12-10T00:00:00.000Z');
    const lateReturn = new Date('2026-12-14T09:00:00.000Z');

    expect(calculateFine(dueDate, lateReturn, 1.5)).toBe(6);
    expect(calculateFine('2026-12-01', '2026-12-04', 0.3)).toBe(0.9);
  });
});
