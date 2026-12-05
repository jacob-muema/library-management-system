import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { Prisma } from '@prisma/client';

export interface FindAllBooksParams {
  genreId?: number;
  search?: string;
  page?: number;
  limit?: number;
}

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createBookDto: CreateBookDto) {
    const genre = await this.prisma.genre.findUnique({
      where: { id: createBookDto.genreId },
    });
    if (!genre) {
      throw new NotFoundException(`Genre with ID ${createBookDto.genreId} not found`);
    }

    return this.prisma.book.create({
      data: {
        title: createBookDto.title,
        author: createBookDto.author,
        isbn: createBookDto.isbn,
        totalCopies: createBookDto.totalCopies ?? 1,
        publishedYear: createBookDto.publishedYear,
        genreId: createBookDto.genreId,
      },
      include: {
        genre: true,
      },
    });
  }

  async findAll(
    queryOrGenreId?: FindAllBooksParams | number,
    searchParam?: string,
    pageParam?: number,
    limitParam?: number,
  ) {
    let genreId: number | undefined;
    let search: string | undefined;
    let page: number | undefined;
    let limit: number | undefined;

    if (typeof queryOrGenreId === 'object' && queryOrGenreId !== null) {
      genreId = queryOrGenreId.genreId;
      search = queryOrGenreId.search;
      page = queryOrGenreId.page;
      limit = queryOrGenreId.limit;
    } else {
      genreId = typeof queryOrGenreId === 'number' ? queryOrGenreId : undefined;
      search = searchParam;
      page = pageParam;
      limit = limitParam;
    }

    const where: Prisma.BookWhereInput = {};

    if (genreId !== undefined && genreId !== null && !isNaN(Number(genreId))) {
      where.genreId = Number(genreId);
    }

    if (search && search.trim() !== '') {
      const term = search.trim();
      where.OR = [
        { title: { contains: term, mode: 'insensitive' } },
        { author: { contains: term, mode: 'insensitive' } },
      ];
    }

    const pageNum = page && Number(page) > 0 ? Number(page) : 1;
    const takeNum = limit && Number(limit) > 0 ? Number(limit) : 10;
    const skipNum = (pageNum - 1) * takeNum;

    return this.prisma.book.findMany({
      where,
      skip: skipNum,
      take: takeNum,
      include: {
        genre: true,
      },
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const book = await this.prisma.book.findUnique({
      where: { id },
      include: {
        genre: true,
      },
    });
    if (!book) {
      throw new NotFoundException(`Book with ID ${id} not found`);
    }
    return book;
  }

  async update(id: number, updateBookDto: UpdateBookDto) {
    await this.findOne(id);

    if (updateBookDto.genreId) {
      const genre = await this.prisma.genre.findUnique({
        where: { id: updateBookDto.genreId },
      });
      if (!genre) {
        throw new NotFoundException(`Genre with ID ${updateBookDto.genreId} not found`);
      }
    }

    return this.prisma.book.update({
      where: { id },
      data: updateBookDto,
      include: {
        genre: true,
      },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    return this.prisma.book.delete({
      where: { id },
    });
  }
}
