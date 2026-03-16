import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { ScheduleModule } from "@nestjs/schedule";
import { BullModule } from "@nestjs/bullmq";

import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { LeadsModule } from "./modules/leads/leads.module";
import { DealsModule } from "./modules/deals/deals.module";
import { ClientsModule } from "./modules/clients/clients.module";
import { ProjectsModule } from "./modules/projects/projects.module";
import { TasksModule } from "./modules/tasks/tasks.module";
import { InvoicesModule } from "./modules/invoices/invoices.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { FilesModule } from "./modules/files/files.module";
import { CommunicationModule } from "./modules/communication/communication.module";
import { AutomationModule } from "./modules/automation/automation.module";
import { ReportsModule } from "./modules/reports/reports.module";
import { KnowledgeBaseModule } from "./modules/knowledge-base/knowledge-base.module";
import { IntegrationsModule } from "./modules/integrations/integrations.module";
import { CampaignsModule } from "./modules/campaigns/campaigns.module";
import { PortalModule } from "./modules/portal/portal.module";
import { WebhooksModule } from "./modules/webhooks/webhooks.module";
import { ApiKeysModule } from "./modules/api-keys/api-keys.module";
import { QuotationsModule } from "./modules/quotations/quotations.module";
import { AgencySettingsModule } from "./modules/agency-settings/agency-settings.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    BullModule.forRoot({
      connection: {
        url: process.env.REDIS_URL || "redis://localhost:6379",
      },
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    LeadsModule,
    DealsModule,
    ClientsModule,
    ProjectsModule,
    TasksModule,
    InvoicesModule,
    NotificationsModule,
    FilesModule,
    CommunicationModule,
    AutomationModule,
    ReportsModule,
    KnowledgeBaseModule,
    IntegrationsModule,
    CampaignsModule,
    PortalModule,
    WebhooksModule,
    ApiKeysModule,
    QuotationsModule,
    AgencySettingsModule,
  ],
})
export class AppModule {}
