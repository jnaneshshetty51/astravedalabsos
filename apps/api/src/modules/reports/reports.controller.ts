import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { ReportsService } from "./reports.service";

@ApiTags("Reports")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("reports")
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get("sales")
  @ApiOperation({ summary: "Sales report: leads, deals, revenue, conversion rate" })
  @ApiQuery({ name: "from", required: false, type: String })
  @ApiQuery({ name: "to", required: false, type: String })
  getSalesReport(@Query("from") from?: string, @Query("to") to?: string) {
    return this.reportsService.getSalesReport(
      from ? new Date(from) : undefined,
      to ? new Date(to) : undefined,
    );
  }

  @Get("projects")
  @ApiOperation({ summary: "Projects report: status breakdown, task completion rate" })
  @ApiQuery({ name: "from", required: false })
  @ApiQuery({ name: "to", required: false })
  getProjectsReport(@Query("from") from?: string, @Query("to") to?: string) {
    return this.reportsService.getProjectsReport(
      from ? new Date(from) : undefined,
      to ? new Date(to) : undefined,
    );
  }

  @Get("marketing")
  @ApiOperation({ summary: "Marketing report: campaigns, CPL, lead sources" })
  getMarketingReport() {
    return this.reportsService.getMarketingReport();
  }

  @Get("team")
  @ApiOperation({ summary: "Team report: tasks and projects per user" })
  getTeamReport() {
    return this.reportsService.getTeamReport();
  }
}
