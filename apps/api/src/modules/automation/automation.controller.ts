import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { AutomationService } from "./automation.service";

@ApiTags("Automation")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("automation")
export class AutomationController {
  constructor(private readonly automationService: AutomationService) {}

  @Get()
  @ApiOperation({ summary: "List all automations" })
  findAll() {
    return this.automationService.findAll();
  }

  @Get(":id")
  @ApiOperation({ summary: "Get automation by ID" })
  findOne(@Param("id") id: string) {
    return this.automationService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: "Create new automation" })
  create(@Body() dto: any) {
    return this.automationService.create(dto);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update automation" })
  update(@Param("id") id: string, @Body() dto: any) {
    return this.automationService.update(id, dto);
  }

  @Patch(":id/toggle")
  @ApiOperation({ summary: "Toggle automation active/inactive" })
  toggle(@Param("id") id: string) {
    return this.automationService.toggle(id);
  }

  @Post(":id/trigger")
  @ApiOperation({ summary: "Manually trigger an automation" })
  trigger(@Param("id") id: string) {
    return this.automationService.triggerManual(id);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete automation" })
  remove(@Param("id") id: string) {
    return this.automationService.remove(id);
  }
}
