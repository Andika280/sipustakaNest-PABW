import {
  Dependencies,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { existsSync } from 'node:fs';
import { Like } from 'typeorm';
import { Book } from './book.entity';
import { deleteStoredFile } from './upload.config';

@Injectable()
@Dependencies(getRepositoryToken(Book), ConfigService)
export class BooksService {
  constructor(booksRepository, config) {
    this.booksRepository = booksRepository;
    this.config = config;
  }

  toResponse(book) {
    const appUrl = this.config.get('APP_URL') || 'http://localhost:3000';
    return {
      id: book.id,
      judul: book.judul,
      penulis: book.penulis,
      penerbit: book.penerbit,
      tahun_terbit: book.tahun_terbit,
      stok: book.stok,
      cover: book.cover,
      cover_name: book.cover_name,
      cover_url: book.cover ? `${appUrl}/api/books/${book.id}/cover` : null,
      created_at: book.created_at,
      updated_at: book.updated_at,
    };
  }

  async findEntity(id) {
    const book = await this.booksRepository.findOne({
      where: { id: Number(id) },
    });
    if (!book) throw new NotFoundException('Buku tidak ditemukan');
    return book;
  }

  async findAll(search) {
    const where = search
      ? [
          { judul: Like(`%${search}%`) },
          { penulis: Like(`%${search}%`) },
          { penerbit: Like(`%${search}%`) },
        ]
      : undefined;

    const books = await this.booksRepository.find({
      where,
      order: { created_at: 'DESC' },
    });
    return books.map((book) => this.toResponse(book));
  }

  async findOne(id) {
    return this.toResponse(await this.findEntity(id));
  }

  async create(data, file) {
    const book = await this.booksRepository.save(
      this.booksRepository.create({
        judul: data.judul,
        penulis: data.penulis,
        penerbit: data.penerbit,
        tahun_terbit: Number(data.tahun_terbit),
        stok: Number(data.stok),
        cover: file ? file.path : null,
        cover_name: file ? file.originalname : null,
      }),
    );
    return this.findOne(book.id);
  }

  async update(id, data, file) {
    let book;
    try {
      book = await this.findEntity(id);
    } catch (error) {
      deleteStoredFile(file?.path);
      throw error;
    }

    if (data.judul !== undefined) book.judul = data.judul;
    if (data.penulis !== undefined) book.penulis = data.penulis;
    if (data.penerbit !== undefined) book.penerbit = data.penerbit;
    if (data.tahun_terbit !== undefined) book.tahun_terbit = Number(data.tahun_terbit);
    if (data.stok !== undefined) book.stok = Number(data.stok);

    if (file) {
      deleteStoredFile(book.cover);
      book.cover = file.path;
      book.cover_name = file.originalname;
    } else if (data.remove_cover === '1') {
      deleteStoredFile(book.cover);
      book.cover = null;
      book.cover_name = null;
    }

    await this.booksRepository.save(book);
    return this.findOne(book.id);
  }

  async remove(id) {
    const book = await this.findEntity(id);
    deleteStoredFile(book.cover);
    await this.booksRepository.remove(book);
    return { message: 'Buku berhasil dihapus' };
  }

  async findCover(id) {
    const book = await this.findEntity(id);
    if (!book.cover || !existsSync(book.cover)) {
      throw new NotFoundException('Sampul buku tidak ditemukan');
    }
    return book;
  }
}