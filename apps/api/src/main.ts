import { NestFactory } from "@nestjs/core";
import { ValidationPipe, Logger } from "@nestjs/common";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { ConfigService } from "@nestjs/config";
import helmet from "helmet";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ["log", "error", "warn", "debug"],
  });

  const config = app.get(ConfigService);
  const port = config.get<number>("PORT", 4000);

  // Security
  app.use(helmet());
  app.enableCors({
    origin: config.get("NEXTAUTH_URL", "http://localhost:3000"),
    credentials: true,
  });

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // API prefix
  app.setGlobalPrefix("api");

  // Swagger docs
  const swaggerConfig = new DocumentBuilder()
    .setTitle("AgencyOS API")
    .setDescription("Astraveda Labs Agency Operating System")
    .setVersion("1.0")
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup("api/docs", app, document);

  await app.listen(port);
  Logger.log(`AgencyOS API running at http://localhost:${port}/api`, "Bootstrap");
  Logger.log(`Swagger docs at http://localhost:${port}/api/docs`, "Bootstrap");
}

bootstrap();
