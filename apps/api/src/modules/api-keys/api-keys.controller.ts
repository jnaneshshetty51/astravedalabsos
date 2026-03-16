import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiKeysService } from './api-keys.service';

@ApiTags('API Keys')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('api-keys')
export class ApiKeysController {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  @Get()
  @ApiOperation({ summary: 'List all API keys' })
  findAll() {
    return this.apiKeysService.findAll();
  }

  @Post()
  @ApiOperation({ summary: 'Create a new API key' })
  create(@Body() dto: { name: string }) {
    return this.apiKeysService.create(dto.name);
  }

  @Patch(':id/toggle')
  @ApiOperation({ summary: 'Toggle API key active status' })
  toggleActive(@Param('id') id: string) {
    return this.apiKeysService.toggleActive(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete an API key' })
  delete(@Param('id') id: string) {
    return this.apiKeysService.delete(id);
  }
}
