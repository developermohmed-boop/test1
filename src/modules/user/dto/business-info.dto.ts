import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { BusinessPosition } from '@base/base.enum';

export class CreateBusinessInfoDto {
  type: string;
  name: string;

  @IsEnum(BusinessPosition)
  position: BusinessPosition;

  region: string;
  address: string;
  city: string;
  postcode: string;
  industry: string;
  @ApiPropertyOptional({ nullable: true, format: 'hostname' })
  website?: string | null = null;
  size: string;
}

export class UpdateBusinessInfoDto extends PartialType(CreateBusinessInfoDto) {}
