import { Controller, Get, Post, Patch, Delete, Param, Body, Query, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CampaignsService } from "./campaigns.service";
import { CreateCampaignDto } from "./dto/create-campaign.dto";
import { UpdateCampaignDto } from "./dto/update-campaign.dto";

@ApiTags("Campaigns")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("campaigns")
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Get()
  @ApiOperation({ summary: "List campaigns" })
  findAll(@Query() filters: any) {
    return this.campaignsService.findAll(filters);
  }

  @Get("metrics")
  @ApiOperation({ summary: "Get overall campaign metrics" })
  getMetrics() {
    return this.campaignsService.getOverallMetrics();
  }

  @Get(":id")
  @ApiOperation({ summary: "Get campaign by ID" })
  findOne(@Param("id") id: string) {
    return this.campaignsService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: "Create campaign" })
  create(@Body() dto: CreateCampaignDto) {
    return this.campaignsService.create(dto);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update campaign" })
  update(@Param("id") id: string, @Body() dto: UpdateCampaignDto) {
    return this.campaignsService.update(id, dto);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete campaign" })
  remove(@Param("id") id: string) {
    return this.campaignsService.remove(id);
  }
}
