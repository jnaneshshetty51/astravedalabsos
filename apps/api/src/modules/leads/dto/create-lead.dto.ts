import { IsString, IsEmail, IsOptional, IsEnum, IsNumber, IsArray } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { LeadSource, ServiceInterest } from "@prisma/client";

export class CreateLeadDto {
  @ApiProperty() @IsString() name: string;
  @ApiProperty() @IsString() phone: string;
  @ApiPropertyOptional() @IsOptional() @IsEmail() email?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() company?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() website?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() country?: string;
  @ApiProperty({ enum: LeadSource }) @IsEnum(LeadSource) source: LeadSource;
  @ApiPropertyOptional() @IsOptional() @IsNumber() budget?: number;
  @ApiPropertyOptional({ enum: ServiceInterest, isArray: true })
  @IsOptional() @IsArray() servicesWanted?: ServiceInterest[];
  @ApiPropertyOptional() @IsOptional() @IsString() projectTimeline?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() campaign?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() adsetId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() adId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() leadFormId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() utmSource?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() utmMedium?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() utmCampaign?: string;
}
