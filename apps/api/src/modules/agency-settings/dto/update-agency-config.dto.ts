import { IsString, IsOptional, IsEmail, IsUrl } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateAgencyConfigDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @IsUrl()
  @IsOptional()
  website?: string;

  @ApiPropertyOptional()
  @IsEmail()
  @IsOptional()
  email?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  gstNumber?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  logo?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  smtpHost?: string;

  @ApiPropertyOptional()
  @IsOptional()
  smtpPort?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  smtpUser?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  smtpPass?: string;

  @ApiPropertyOptional()
  @IsEmail()
  @IsOptional()
  smtpFrom?: string;
}
