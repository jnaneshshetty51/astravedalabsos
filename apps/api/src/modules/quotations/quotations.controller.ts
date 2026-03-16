import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { QuotationsService } from './quotations.service';
import { CreateQuotationDto } from './dto/create-quotation.dto';
import { UpdateQuotationDto } from './dto/update-quotation.dto';

@ApiTags('Quotations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('quotations')
export class QuotationsController {
  constructor(private readonly quotationsService: QuotationsService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get quotation statistics' })
  getStats() {
    return this.quotationsService.getStats();
  }

  @Get()
  @ApiOperation({ summary: 'List quotations' })
  @ApiQuery({ name: 'clientId', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @Query('clientId') clientId?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.quotationsService.findAll({
      clientId,
      status,
      search,
      page: page ? +page : undefined,
      limit: limit ? +limit : undefined,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get quotation by ID' })
  findOne(@Param('id') id: string) {
    return this.quotationsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create quotation' })
  create(@Body() dto: CreateQuotationDto) {
    return this.quotationsService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update quotation' })
  update(@Param('id') id: string, @Body() dto: UpdateQuotationDto) {
    return this.quotationsService.update(id, dto);
  }

  @Post(':id/send')
  @ApiOperation({ summary: 'Mark quotation as SENT' })
  @HttpCode(HttpStatus.OK)
  send(@Param('id') id: string) {
    return this.quotationsService.send(id);
  }

  @Post(':id/approve')
  @ApiOperation({ summary: 'Approve quotation' })
  @HttpCode(HttpStatus.OK)
  approve(@Param('id') id: string) {
    return this.quotationsService.approve(id);
  }

  @Post(':id/reject')
  @ApiOperation({ summary: 'Reject quotation' })
  @HttpCode(HttpStatus.OK)
  reject(@Param('id') id: string) {
    return this.quotationsService.reject(id);
  }

  @Post(':id/convert')
  @ApiOperation({ summary: 'Convert approved quotation to invoice' })
  @HttpCode(HttpStatus.OK)
  convert(@Param('id') id: string) {
    return this.quotationsService.convertToInvoice(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete quotation' })
  remove(@Param('id') id: string) {
    return this.quotationsService.remove(id);
  }
}
