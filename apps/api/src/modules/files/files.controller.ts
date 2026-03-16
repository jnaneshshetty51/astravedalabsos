import {
  Controller,
  Get,
  Post,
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
import { FilesService } from './files.service';
import { CreateFileDto } from './dto/create-file.dto';

@ApiTags('Files')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Get('upload-url')
  @ApiOperation({ summary: 'Get S3 presigned URL for file upload' })
  @ApiQuery({ name: 'filename', required: true })
  @ApiQuery({ name: 'mimeType', required: true })
  @ApiQuery({ name: 'projectId', required: false })
  getUploadUrl(
    @Query('filename') filename: string,
    @Query('mimeType') mimeType: string,
    @Query('projectId') projectId?: string,
  ) {
    return this.filesService.getPresignedUploadUrl(filename, mimeType, projectId);
  }

  @Get()
  @ApiOperation({ summary: 'List files' })
  @ApiQuery({ name: 'projectId', required: false })
  @ApiQuery({ name: 'taskId', required: false })
  @ApiQuery({ name: 'clientId', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  findAll(
    @Query('projectId') projectId?: string,
    @Query('taskId') taskId?: string,
    @Query('clientId') clientId?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.filesService.findAll({
      projectId,
      taskId,
      page: page ? +page : undefined,
      limit: limit ? +limit : undefined,
    });
  }

  @Post()
  @ApiOperation({ summary: 'Save file metadata after upload' })
  create(@Body() dto: any, @Req() req: any) {
    return this.filesService.create({
      name: dto.filename ?? dto.originalName ?? dto.name ?? "file",
      url: dto.url,
      size: dto.size,
      mimeType: dto.mimeType,
      projectId: dto.projectId,
      taskId: dto.taskId,
    }, req.user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a file' })
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id') id: string) {
    return this.filesService.remove(id);
  }
}
