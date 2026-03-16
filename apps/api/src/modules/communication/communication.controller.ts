import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CommunicationService } from './communication.service';
import { CreateChannelDto } from './dto/create-channel.dto';
import { SendMessageDto } from './dto/send-message.dto';

@ApiTags('Communication')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('communication')
export class CommunicationController {
  constructor(private readonly communicationService: CommunicationService) {}

  @Get('channels')
  @ApiOperation({ summary: 'Get all channels for current user' })
  getChannels(@Req() req: any) {
    return this.communicationService.getChannels(req.user.id);
  }

  @Post('channels')
  @ApiOperation({ summary: 'Create a new channel' })
  createChannel(@Body() dto: CreateChannelDto, @Req() req: any) {
    return this.communicationService.createChannel(dto, req.user.id);
  }

  @Get('channels/:id/messages')
  @ApiOperation({ summary: 'Get messages in a channel' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getMessages(
    @Param('id') id: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.communicationService.getMessages(id, {
      page: page ? +page : undefined,
      limit: limit ? +limit : undefined,
    });
  }

  @Post('channels/:id/messages')
  @ApiOperation({ summary: 'Send a message to a channel' })
  sendMessage(
    @Param('id') id: string,
    @Body() dto: SendMessageDto,
    @Req() req: any,
  ) {
    return this.communicationService.sendMessage(id, req.user.id, dto);
  }
}
