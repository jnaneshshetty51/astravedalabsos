import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { WebhooksService } from './webhooks.service';

@ApiTags('Webhooks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  @Get()
  @ApiOperation({ summary: 'List all webhook configurations' })
  findAll() {
    return this.webhooksService.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Create a new webhook' })
  create(@Body() dto: { url: string; description?: string; eventTypes: string[] }) {
    return this.webhooksService.create(dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update webhook configuration' })
  update(
    @Param('id') id: string,
    @Body() dto: { url?: string; description?: string; eventTypes?: string[]; isActive?: boolean },
  ) {
    return this.webhooksService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a webhook' })
  delete(@Param('id') id: string) {
    return this.webhooksService.delete(id);
  }
}
