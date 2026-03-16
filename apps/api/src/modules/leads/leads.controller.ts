import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Request,
  UseGuards,
} from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { LeadsService } from "./leads.service";
import { CreateLeadDto } from "./dto/create-lead.dto";
import { UpdateLeadDto } from "./dto/update-lead.dto";

@ApiTags("Leads")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("leads")
export class LeadsController {
  constructor(private readonly leadsService: LeadsService) {}

  @Get()
  @ApiOperation({ summary: "List all leads with filters and pagination" })
  @ApiQuery({ name: "status", required: false })
  @ApiQuery({ name: "source", required: false })
  @ApiQuery({ name: "search", required: false })
  @ApiQuery({ name: "page", required: false })
  @ApiQuery({ name: "limit", required: false })
  findAll(@Query() filters: any) {
    return this.leadsService.findAll(filters);
  }

  @Get("stats")
  @ApiOperation({ summary: "Get lead statistics for dashboard" })
  getStats() {
    return this.leadsService.getStats();
  }

  @Get(":id")
  @ApiOperation({ summary: "Get lead by ID" })
  findOne(@Param("id") id: string) {
    return this.leadsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: "Create a new lead" })
  create(@Body() dto: CreateLeadDto, @Request() req: any) {
    return this.leadsService.create(dto, req.user.id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update lead details" })
  update(@Param("id") id: string, @Body() dto: UpdateLeadDto, @Request() req: any) {
    return this.leadsService.update(id, dto, req.user.id);
  }

  @Patch(":id/status")
  @ApiOperation({ summary: "Update lead status" })
  updateStatus(
    @Param("id") id: string,
    @Body("status") status: any,
    @Request() req: any,
  ) {
    return this.leadsService.updateStatus(id, status, req.user.id);
  }

  @Patch(":id/assign")
  @ApiOperation({ summary: "Assign lead to a team member" })
  assign(
    @Param("id") id: string,
    @Body("userId") userId: string,
    @Request() req: any,
  ) {
    return this.leadsService.assign(id, userId, req.user.id);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete a lead" })
  remove(@Param("id") id: string) {
    return this.leadsService.remove(id);
  }
}
