import { Transform } from 'class-transformer';
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

const toNumber = ({ value }) => {
  if (value === '' || value === null || value === undefined) return undefined;
  return Number(value);
};

export class CreateLoanDto {
  @Transform(toNumber)
  @IsNotEmpty({ message: 'ID buku wajib diisi' })
  @IsInt({ message: 'ID buku harus berupa angka bulat' })
  @Min(1, { message: 'ID buku tidak valid' })
  book_id;

  @IsOptional()
  @IsString()
  tanggal_pinjam;

  @IsOptional()
  @IsString()
  tanggal_kembali;

  @IsOptional()
  @IsIn(['Dipinjam', 'Dikembalikan'])
  status;
}