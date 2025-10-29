import {
  PostBankBankModel,
  PostBankBankModelFeaturesEnum,
  PostBankBankModelTypeEnum,
  PostSupportedPayoutSymbolsBankModel,
} from '@cybrid/cybrid-api-bank-typescript';
import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsEnum } from 'class-validator';

export class CreateBankDto implements PostBankBankModel {
  name: string;

  cors_allowed_origins?: string[];

  @ApiProperty({ type: 'array', enum: PostBankBankModelFeaturesEnum })
  @IsArray({ each: true })
  features: PostBankBankModelFeaturesEnum[];

  supported_country_codes: string[];
  supported_fiat_account_assets: string[];
  supported_payout_symbols?: PostSupportedPayoutSymbolsBankModel[];
  supported_trading_symbols: string[];

  @IsEnum(PostBankBankModelTypeEnum)
  type: PostBankBankModelTypeEnum;
}
