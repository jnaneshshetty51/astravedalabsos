import { Module } from '@nestjs/common';
import { AgencySettingsService } from './agency-settings.service';
import { AgencySettingsController } from './agency-settings.controller';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [AgencySettingsService],
  controllers: [AgencySettingsController],
  exports: [AgencySettingsService],
})
export class AgencySettingsModule {}
