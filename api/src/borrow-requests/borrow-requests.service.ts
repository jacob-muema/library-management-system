import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestStatusDto } from './dto/update-borrow-request-status.dto';
import { calculateFine } from './fine-calculator';

const DEFAULT_LOAN_DAYS = 14;

const BORROW_INCLUDE = {
  user: {
    select: { id: true, name: true, email: true, role: true },
  },
  book: {
    include: { genre: true },
  },
};

@Injectable()
export class BorrowRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const requestedIds = dto.bookIds?.length
      ? Array.from(new Set(dto.bookIds))
      : dto.bookId !== undefined
        ? [dto.bookId]
        : [];

    if (requestedIds.length === 0) {
      throw new BadRequestException('Provide bookId or a non-empty bookIds array.');
    }

    const books = await this.prisma.book.findMany({
      where: { id: { in: requestedIds } },
    });
    if (books.length !== requestedIds.length) {
      const foundIds = new Set(books.map((b) => b.id));
      const missing = requestedIds.filter((id) => !foundIds.has(id));
      throw new NotFoundException(`Book(s) not found: ${missing.join(', ')}`);
    }

    const now = new Date();
    const dueDate = dto.dueDate
      ? new Date(dto.dueDate)
      : new Date(now.getTime() + DEFAULT_LOAN_DAYS * 24 * 60 * 60 * 1000);

    if (Number.isNaN(dueDate.getTime())) {
      throw new BadRequestException('Invalid dueDate provided.');
    }

    const created = await this.prisma.$transaction(
      requestedIds.map((bookId) =>
        this.prisma.borrowRequest.create({
          data: {
            userId,
            bookId,
            dueDate,
            status: BorrowStatus.PENDING,
          },
          include: BORROW_INCLUDE,
        }),
      ),
    );

    return dto.bookIds?.length ? created : created[0];
  }

  async findAll(status?: BorrowStatus) {
    return this.prisma.borrowRequest.findMany({
      where: status ? { status } : undefined,
      include: BORROW_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByUser(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      include: BORROW_INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateStatus(id: number, dto: UpdateBorrowRequestStatusDto) {
    const existing = await this.prisma.borrowRequest.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException(`BorrowRequest with ID ${id} not found`);
    }

    let returnedAt = existing.returnedAt;
    let fineAmount = existing.fineAmount;

    if (dto.status === BorrowStatus.RETURNED) {
      returnedAt = dto.returnedAt ? new Date(dto.returnedAt) : new Date();
      if (Number.isNaN(returnedAt.getTime())) {
        throw new BadRequestException('Invalid returnedAt date.');
      }
      fineAmount = calculateFine(existing.dueDate, returnedAt, dto.ratePerDay);
    }

    return this.prisma.borrowRequest.update({
      where: { id },
      data: {
        status: dto.status,
        returnedAt,
        fineAmount,
      },
      include: BORROW_INCLUDE,
    });
  }
}
