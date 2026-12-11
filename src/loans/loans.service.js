import {
  Dependencies,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Book } from '../books/book.entity';
import { Loan } from './loan.entity';

@Injectable()
@Dependencies(getRepositoryToken(Loan), getRepositoryToken(Book), ConfigService)
export class LoansService {
  constructor(loansRepository, booksRepository, config) {
    this.loansRepository = loansRepository;
    this.booksRepository = booksRepository;
    this.config = config;
  }

  toResponse(loan) {
    const appUrl = this.config.get('APP_URL') || 'http://localhost:3000';
    return {
      id: loan.id,
      user_id: loan.user_id,
      book_id: loan.book_id,
      tanggal_pinjam: loan.tanggal_pinjam,
      tanggal_kembali: loan.tanggal_kembali,
      status: loan.status,
      created_at: loan.created_at,
      updated_at: loan.updated_at,
      book: loan.book
        ? {
            id: loan.book.id,
            judul: loan.book.judul,
            penulis: loan.book.penulis,
            penerbit: loan.book.penerbit,
            tahun_terbit: loan.book.tahun_terbit,
            stok: loan.book.stok,
            cover_url: loan.book.cover ? `${appUrl}/api/books/${loan.book.id}/cover` : null,
          }
        : null,
      user: loan.user
        ? {
            id: loan.user.id,
            name: loan.user.name,
            email: loan.user.email,
          }
        : null,
    };
  }

  async findEntity(id) {
    const loan = await this.loansRepository.findOne({
      where: { id: Number(id) },
      relations: { book: true, user: true },
    });
    if (!loan) throw new NotFoundException('Data peminjaman tidak ditemukan');
    return loan;
  }

  async findAllByUser(userId) {
    const list = await this.loansRepository.find({
      where: { user_id: Number(userId) },
      relations: { book: true, user: true },
      order: { created_at: 'DESC' },
    });
    return list.map((item) => this.toResponse(item));
  }

  async findOne(id, userId) {
    const loan = await this.findEntity(id);
    if (loan.user_id !== Number(userId)) {
      throw new ForbiddenException('Anda tidak memiliki akses ke data peminjaman ini');
    }
    return this.toResponse(loan);
  }

  async create(data, userId) {
    const book = await this.booksRepository.findOne({
      where: { id: Number(data.book_id) },
    });
    if (!book) {
      throw new UnprocessableEntityException({
        message: 'Data yang dikirim tidak valid',
        errors: { book_id: ['Buku yang dipilih tidak ditemukan'] },
      });
    }

    if (book.stok <= 0) {
      throw new UnprocessableEntityException({
        message: 'Stok buku habis',
        errors: { book_id: ['Stok buku sedang kosong'] },
      });
    }

    book.stok -= 1;
    await this.booksRepository.save(book);

    const today = new Date().toISOString().slice(0, 10);
    const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);

    const loan = await this.loansRepository.save(
      this.loansRepository.create({
        user_id: Number(userId),
        book_id: book.id,
        tanggal_pinjam: data.tanggal_pinjam || today,
        tanggal_kembali: data.tanggal_kembali || nextWeek,
        status: 'Dipinjam',
      }),
    );

    return this.toResponse(await this.findEntity(loan.id));
  }

  async returnLoan(id, userId, data = {}) {
    const loan = await this.findEntity(id);
    if (loan.user_id !== Number(userId)) {
      throw new ForbiddenException('Anda tidak berhak mengubah data peminjaman pengguna lain');
    }

    if (loan.status !== 'Dikembalikan') {
      loan.status = 'Dikembalikan';
      if (data.tanggal_kembali) loan.tanggal_kembali = data.tanggal_kembali;
      await this.loansRepository.save(loan);

      if (loan.book) {
        loan.book.stok += 1;
        await this.booksRepository.save(loan.book);
      }
    }

    return this.toResponse(await this.findEntity(loan.id));
  }

  async remove(id, userId) {
    const loan = await this.findEntity(id);
    if (loan.user_id !== Number(userId)) {
      throw new ForbiddenException('Anda tidak berhak menghapus data peminjaman pengguna lain');
    }

    if (loan.status !== 'Dikembalikan' && loan.book) {
      loan.book.stok += 1;
      await this.booksRepository.save(loan.book);
    }

    await this.loansRepository.remove(loan);
    return { message: 'Data peminjaman berhasil dihapus' };
  }
}