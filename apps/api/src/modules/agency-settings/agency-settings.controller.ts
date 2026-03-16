import { Controller, Get, Patch, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AgencySettingsService } from './agency-settings.service';
import { UpdateAgencyConfigDto } from './dto/update-agency-config.dto';

@ApiTags('Settings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('settings/agency')
export class AgencySettingsController {
  constructor(private readonly agencySettingsService: AgencySettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get agency configuration' })
  getConfig() {
    return this.agencySettingsService.getConfig();
  }

  @Patch()
  @ApiOperation({ summary: 'Update agency configuration' })
  update(@Body() dto: UpdateAgencyConfigDto) {
    return this.agencySettingsService.updateConfig(dto);
  }

  @Post('test-smtp')
  @ApiOperation({ summary: 'Test SMTP connection' })
  testSmtp() {
    return this.agencySettingsService.testSmtpConnection();
  }
}
