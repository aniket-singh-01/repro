import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

class ViewportDto {
  @IsInt() width!: number;
  @IsInt() height!: number;
}

class ConsoleErrorDto {
  @IsString() @MaxLength(4000) message!: string;
  @IsOptional() @IsString() @MaxLength(8000) stack?: string;
  @IsNumber() at!: number;
}

class FailedRequestDto {
  @IsString() @MaxLength(2000) url!: string;
  @IsString() @MaxLength(10) method!: string;
  @IsInt() status!: number;
  @IsNumber() at!: number;
}

class ClickStepDto {
  @IsString() @MaxLength(500) selector!: string;
  @IsOptional() @IsString() @MaxLength(200) text?: string;
  @IsNumber() at!: number;
}

class EvidenceDto {
  @IsArray() @ValidateNested({ each: true }) @Type(() => ConsoleErrorDto)
  consoleErrors!: ConsoleErrorDto[];

  @IsArray() @ValidateNested({ each: true }) @Type(() => FailedRequestDto)
  failedRequests!: FailedRequestDto[];

  @IsArray() @ValidateNested({ each: true }) @Type(() => ClickStepDto)
  clickPath!: ClickStepDto[];

  @IsOptional() @IsString() screenshotDataUrl?: string;

  @ValidateNested() @Type(() => ViewportDto) viewport!: ViewportDto;

  @IsString() @MaxLength(500) userAgent!: string;

  @IsOptional() @IsString() @MaxLength(100) appVersion?: string;
}

export class CreateReportDto {
  @IsString() @MinLength(1) installKey!: string;

  @IsString() @MinLength(3) @MaxLength(1000) complaint!: string;

  @IsUrl({ require_tld: false }) pageUrl!: string;

  @ValidateNested() @Type(() => EvidenceDto) evidence!: EvidenceDto;
}
