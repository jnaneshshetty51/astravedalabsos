import { Controller, Get, Post, Patch, Delete, Param, Body, Query, Request, UseGuards } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { KnowledgeBaseService } from "./knowledge-base.service";
import { CreateKnowledgeArticleDto } from "./dto/create-article.dto";
import { UpdateKnowledgeArticleDto } from "./dto/update-article.dto";

@ApiTags("Knowledge Base")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("knowledge-base")
export class KnowledgeBaseController {
  constructor(private readonly kbService: KnowledgeBaseService) {}

  @Get()
  @ApiOperation({ summary: "List all articles" })
  findAll(@Query() filters: any) {
    return this.kbService.findAll(filters);
  }

  @Get(":id")
  @ApiOperation({ summary: "Get article by ID or slug" })
  findOne(@Param("id") id: string) {
    return this.kbService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: "Create new article" })
  create(@Body() dto: CreateKnowledgeArticleDto, @Request() req: any) {
    return this.kbService.create(dto, req.user.id);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update article" })
  update(@Param("id") id: string, @Body() dto: UpdateKnowledgeArticleDto) {
    return this.kbService.update(id, dto);
  }

  @Patch(":id/publish")
  @ApiOperation({ summary: "Publish article" })
  publish(@Param("id") id: string) {
    return this.kbService.publish(id);
  }

  @Delete(":id")
  @ApiOperation({ summary: "Delete article" })
  remove(@Param("id") id: string) {
    return this.kbService.remove(id);
  }
}
