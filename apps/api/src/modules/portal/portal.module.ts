import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { ConfigService } from "@nestjs/config";
import { PortalController } from "./portal.controller";
import { PortalService } from "./portal.service";

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get("JWT_SECRET") + "_portal",
        signOptions: { expiresIn: "7d" },
      }),
    }),
  ],
  controllers: [PortalController],
  providers: [PortalService],
})
export class PortalModule {}
