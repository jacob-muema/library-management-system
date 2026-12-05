import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

const BOOKING_INCLUDE = {
  user: {
    select: { id: true, name: true, email: true, role: true },
  },
  space: true,
};

function parseDateAndTime(dateInput: string, timeInput: string): Date {
  const dateOnlyMatch = dateInput.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  const timeOnlyMatch = timeInput.trim().match(/^(\d{2}:\d{2})(?::(\d{2}))?$/);

  if (dateOnlyMatch && timeOnlyMatch) {
    const seconds = timeOnlyMatch[2] ?? '00';
    return new Date(`${dateOnlyMatch[1]}T${timeOnlyMatch[1]}:${seconds}.000Z`);
  }

  return new Date(timeInput);
}

function parseBookingDate(dateInput: string): Date {
  const dateOnlyMatch = dateInput.trim().match(/^(\d{4}-\d{2}-\d{2})/);
  if (dateOnlyMatch) {
    return new Date(`${dateOnlyMatch[1]}T00:00:00.000Z`);
  }
  return new Date(dateInput);
}

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAllSpaces() {
    return this.prisma.space.findMany({
      orderBy: { id: 'asc' },
    });
  }

  async create(userId: number, dto: CreateBookingDto) {
    const space = await this.prisma.space.findUnique({
      where: { id: dto.spaceId },
    });
    if (!space) {
      throw new NotFoundException(`Space with ID ${dto.spaceId} not found`);
    }

    const bookingDate = parseBookingDate(dto.date);
    const startTime = parseDateAndTime(dto.date, dto.startTime);
    const endTime = parseDateAndTime(dto.date, dto.endTime);

    if (
      Number.isNaN(bookingDate.getTime()) ||
      Number.isNaN(startTime.getTime()) ||
      Number.isNaN(endTime.getTime())
    ) {
      throw new BadRequestException('Invalid date, startTime, or endTime provided.');
    }

    if (endTime <= startTime) {
      throw new BadRequestException('End time must be after start time.');
    }

    const conflict = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        status: BookingStatus.CONFIRMED,
        startTime: { lt: endTime },
        endTime: { gt: startTime },
      },
    });

    if (conflict) {
      throw new ConflictException(
        'This study space is already booked for the requested time slot.',
      );
    }

    return this.prisma.booking.create({
      data: {
        userId,
        spaceId: dto.spaceId,
        date: bookingDate,
        startTime,
        endTime,
        notes: dto.notes?.trim() || null,
        status: BookingStatus.CONFIRMED,
      },
      include: BOOKING_INCLUDE,
    });
  }

  async findAll(status?: BookingStatus) {
    return this.prisma.booking.findMany({
      where: status ? { status } : undefined,
      include: BOOKING_INCLUDE,
      orderBy: { startTime: 'desc' },
    });
  }

  async findByUser(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: BOOKING_INCLUDE,
      orderBy: { startTime: 'desc' },
    });
  }

  async cancel(id: number, userId: number, role: Role) {
    const existing = await this.prisma.booking.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException(`Booking with ID ${id} not found`);
    }

    if (existing.userId !== userId && role !== Role.LIBRARIAN) {
      throw new ForbiddenException('You can only cancel your own bookings.');
    }

    return this.prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.CANCELLED },
      include: BOOKING_INCLUDE,
    });
  }
}
