import { Module } from '@nestjs/common';
import { GenresModule } from './genres/genres.module';
import { BooksModule } from './books/books.module';
import { AuthModule } from './auth/auth.module';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [PrismaModule, AuthModule, GenresModule, BooksModule, UsersModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
