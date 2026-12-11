import { IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateLoanDto {
  @IsOptional()
  @IsIn(['Dipinjam', 'Dikembalikan'])
  status;

  @IsOptional()
  @IsString()
  tanggal_kembali;

  @IsOptional()
  @IsIn(['PATCH', 'PUT'])
  _method;
}