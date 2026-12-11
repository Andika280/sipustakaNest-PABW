import {
  Bind,
  Body,
  Controller,
  Delete,
  Dependencies,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { validationPipe } from '../common/validation.pipe';
import { CreateLoanDto } from './dto/create-loan.dto';
import { UpdateLoanDto } from './dto/update-loan.dto';
import { LoansService } from './loans.service';

@Controller('loans')
@UseGuards(JwtAuthGuard)
@Dependencies(LoansService)
export class LoansController {
  constructor(loansService) {
    this.loansService = loansService;
  }

  @Get()
  @Bind(Req())
  findAll(request) {
    return this.loansService.findAllByUser(request.user.sub);
  }

  @Get(':id')
  @Bind(Param('id'), Req())
  findOne(id, request) {
    return this.loansService.findOne(id, request.user.sub);
  }

  @Post()
  @Bind(Req(), Body(validationPipe(CreateLoanDto)))
  create(request, body) {
    return this.loansService.create(body, request.user.sub);
  }

  @Patch(':id/return')
  @Bind(Param('id'), Req())
  returnLoan(id, request) {
    return this.loansService.returnLoan(id, request.user.sub);
  }

  @Post(':id/return')
  @HttpCode(HttpStatus.OK)
  @Bind(Param('id'), Req())
  returnLoanPost(id, request) {
    return this.loansService.returnLoan(id, request.user.sub);
  }

  @Patch(':id')
  @Bind(Param('id'), Req(), Body(validationPipe(UpdateLoanDto)))
  updatePatch(id, request, body) {
    return this.loansService.returnLoan(id, request.user.sub, body);
  }

  @Put(':id')
  @Bind(Param('id'), Req(), Body(validationPipe(UpdateLoanDto)))
  updatePut(id, request, body) {
    return this.loansService.returnLoan(id, request.user.sub, body);
  }

  @Post(':id')
  @HttpCode(HttpStatus.OK)
  @Bind(Param('id'), Req(), Body(validationPipe(UpdateLoanDto)))
  updatePost(id, request, body) {
    return this.loansService.returnLoan(id, request.user.sub, body);
  }

  @Delete(':id')
  @Bind(Param('id'), Req())
  remove(id, request) {
    return this.loansService.remove(id, request.user.sub);
  }
}