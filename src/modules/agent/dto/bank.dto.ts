import {
  PatchBankBankModel,
  PostBankBankModel,
  PostBankBankModelFeaturesEnum,
  PostBankBankModelTypeEnum,
  PostSupportedPayoutSymbolsBankModel,
  PostSupportedPayoutSymbolsBankModelParticipantsTypeEnum,
  PostSupportedPayoutSymbolsBankModelRouteEnum,
} from '@cybrid/cybrid-api-bank-typescript';

class PayoutSymbols implements PostSupportedPayoutSymbolsBankModel {
  counter_asset: string;
  country_code: string;
  participants_type: PostSupportedPayoutSymbolsBankModelParticipantsTypeEnum;
  primary_asset: string;
  route: PostSupportedPayoutSymbolsBankModelRouteEnum;
}

export class CreateBankRequestDto implements PostBankBankModel {
  /** bank name */
  name: string;

  /** Select one or more features for the bank */
  features: PostBankBankModelFeaturesEnum[];
  supported_country_codes: string[];
  supported_fiat_account_assets: string[];
  supported_trading_symbols: string[];
  cors_allowed_origins?: string[];
  supported_payout_symbols?: PayoutSymbols[];

  readonly type: PostBankBankModelTypeEnum = PostBankBankModelTypeEnum.Sandbox;
}

export class UpdateBankDto implements PatchBankBankModel {
  /** bank name */
  name?: string;
  cors_allowed_origins?: string[];
  supported_trading_symbols?: string[];
  supported_payout_symbols?: PayoutSymbols[];
}
export class UpdateOrganizationDto {
  name: string;
}
