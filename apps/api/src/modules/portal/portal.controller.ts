import { Controller, Get, Post, Body, Param, Request, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { AuthGuard } from "@nestjs/passport";
import { PortalService } from "./portal.service";

// Portal uses its own JWT guard so we create a simple one inline via @UseGuards(AuthGuard('jwt'))
// but with portal-specific secret. For simplicity using same JWT guard here.
// In production, create a separate PortalJwtStrategy with a different secret.

@ApiTags("Client Portal")
@Controller("portal")
export class PortalController {
  constructor(private readonly portalService: PortalService) {}

  @Post("auth/login")
  @ApiOperation({ summary: "Client portal login" })
  login(@Body() dto: { email: string; password: string }) {
    return this.portalService.login(dto.email, dto.password);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard("jwt"))
  @Get("projects")
  @ApiOperation({ summary: "Get my projects (client)" })
  getProjects(@Request() req: any) {
    return this.portalService.getMyProjects(req.user.clientId ?? req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard("jwt"))
  @Get("invoices")
  @ApiOperation({ summary: "Get my invoices (client)" })
  getInvoices(@Request() req: any) {
    return this.portalService.getMyInvoices(req.user.clientId ?? req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard("jwt"))
  @Get("projects/:id/files")
  @ApiOperation({ summary: "Get files for a project (client)" })
  getProjectFiles(@Param("id") id: string, @Request() req: any) {
    return this.portalService.getProjectFiles(id, req.user.clientId ?? req.user.id);
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard("jwt"))
  @Get("projects/:id/progress")
  @ApiOperation({ summary: "Get project progress (client)" })
  getProjectProgress(@Param("id") id: string, @Request() req: any) {
    return this.portalService.getProjectProgress(id, req.user.clientId ?? req.user.id);
  }
}
