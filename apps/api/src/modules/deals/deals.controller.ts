import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DealsService } from './deals.service';
import { CreateDealDto, DealStage } from './dto/create-deal.dto';
import { UpdateDealDto } from './dto/update-deal.dto';
import { CreateProposalDto } from './dto/create-proposal.dto';

@ApiTags('Deals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('deals')
export class DealsController {
  constructor(private readonly dealsService: DealsService) {}

  @Get('kanban')
  @ApiOperation({ summary: 'Get deals grouped by stage for Kanban board' })
  getKanbanBoard() {
    return this.dealsService.getKanbanBoard();
  }

  @Get()
  @ApiOperation({ summary: 'List all deals' })
  @ApiQuery({ name: 'stage', required: false, enum: DealStage })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @Query('stage') stage?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('assignedToId') assignedToId?: string,
  ) {
    return this.dealsService.findAll({
      stage,
      page: page ? +page : undefined,
      limit: limit ? +limit : undefined,
      assignedToId,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get deal by ID' })
  findOne(@Param('id') id: string) {
    return this.dealsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new deal' })
  create(@Body() dto: CreateDealDto, @Req() req: any) {
    return this.dealsService.create(dto, req.user.id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update deal' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateDealDto,
    @Req() req: any,
  ) {
    return this.dealsService.update(id, dto, req.user.id);
  }

  @Patch(':id/stage')
  @ApiOperation({ summary: 'Update deal stage' })
  updateStage(
    @Param('id') id: string,
    @Body('stage') stage: DealStage,
    @Req() req: any,
  ) {
    return this.dealsService.updateStage(id, stage, req.user.id);
  }

  @Post(':id/proposals')
  @ApiOperation({ summary: 'Create a proposal for a deal' })
  createProposal(
    @Param('id') id: string,
    @Body() dto: CreateProposalDto,
  ) {
    return this.dealsService.createProposal(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete deal (soft)' })
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.dealsService.remove(id);
  }
}
