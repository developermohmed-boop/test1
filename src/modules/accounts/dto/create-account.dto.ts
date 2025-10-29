import { PostAccountBankModelTypeEnum } from '@cybrid/cybrid-api-bank-typescript';

export class CreateAccountDto {
  name?: string = '';
  asset?: string = 'USD';
  type?: PostAccountBankModelTypeEnum = PostAccountBankModelTypeEnum.Fiat;
  labels?: string[];
}
