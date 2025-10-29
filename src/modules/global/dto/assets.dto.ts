import { AssetBankModel } from '@cybrid/cybrid-api-bank-typescript';
import { IsOptional } from 'class-validator';
import { BaseCollectionDto } from '@base/dto/collection.dto';
import { BasePageQueryParamsDto } from '@base/dto/page-query-params.dto';

export class Asset implements AssetBankModel {
  code: string;
  decimals: number;
  name: string;
  symbol: string;
  type: string;
}
export class AssetsListRequestDto extends BasePageQueryParamsDto {
  @IsOptional()
  code?: string;
}
export class AssetsListResponseDto extends BaseCollectionDto(Asset) {}
