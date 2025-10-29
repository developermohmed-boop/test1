import { BankAdaptor } from './adaptors/cybrid.bank.adaptor';
import { OrganizationAdaptor } from './adaptors/cybrid.organization.adaptor';

export const BANK_PROVIDER_SERVICE_KEY = 'BANK_KEY';

// 👇 interfaces
export interface IBankProviderService {}
export interface IOrganizationService {}

export interface IBankService {
  organizationAdaptor: OrganizationAdaptor;
  bankAdaptor: BankAdaptor;
}
