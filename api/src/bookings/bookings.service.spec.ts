import { ConflictException } from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { BookingsService } from './bookings.service';

describe('BookingsService', () => {
  it('throws ConflictException when prisma.booking.findFirst finds an overlapping booking', async () => {
    const prismaMock = {
      space: {
        findUnique: jest.fn().mockResolvedValue({ id: 1, name: 'Quiet Study Room A', capacity: 2 }),
      },
      booking: {
        findFirst: jest.fn().mockResolvedValue({ id: 99, status: BookingStatus.CONFIRMED }),
        create: jest.fn(),
      },
    } as any;

    const service = new BookingsService(prismaMock);

    await expect(
      service.create(1, {
        spaceId: 1,
        date: '2026-12-10',
        startTime: '14:00',
        endTime: '16:00',
      }),
    ).rejects.toThrow(ConflictException);

    expect(prismaMock.booking.findFirst).toHaveBeenCalledTimes(1);
    expect(prismaMock.booking.create).not.toHaveBeenCalled();
  });

  it('creates a confirmed booking when no overlap exists', async () => {
    const createdBooking = { id: 10, spaceId: 1, status: BookingStatus.CONFIRMED };
    const prismaMock = {
      space: {
        findUnique: jest.fn().mockResolvedValue({ id: 1, name: 'Quiet Study Room A', capacity: 2 }),
      },
      booking: {
        findFirst: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockResolvedValue(createdBooking),
      },
    } as any;

    const service = new BookingsService(prismaMock);
    const result = await service.create(5, {
      spaceId: 1,
      date: '2026-12-10',
      startTime: '14:00',
      endTime: '16:00',
    });

    expect(result).toEqual(createdBooking);
    expect(prismaMock.booking.create).toHaveBeenCalledTimes(1);
  });
});
