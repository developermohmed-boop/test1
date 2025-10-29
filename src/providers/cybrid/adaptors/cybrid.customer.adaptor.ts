import * as Bank from '@cybrid/cybrid-api-bank-typescript';
import * as ID from '@cybrid/cybrid-api-id-typescript';
import * as Organization from '@cybrid/cybrid-api-organization-typescript';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';
import { lastValueFrom } from 'rxjs';
import { IOrganizationService } from '../cybrid.interface';

// https://organization.sandbox.cybrid.app/api/schema/swagger-ui/index.html
// this all Scopes for Organizeation
const actions = ['read', 'pii:read', 'write', 'execute'];
const GLOBAL_ORGANIZATIONS_SCOPES = [
  // sorted form A ⬇️ Z
  ['accounts:read'],
  ['banks:read', 'banks:write', 'banks:execute'],
  ['bank_applications:execute'],
  ['counterparties:read', 'counterparties:pii:read'],
  ['customers:read', 'customers:pii:read'],
  ['deposit_addresses:read'],
  ['deposit_bank_accounts:read'],
  ['external_bank_accounts:read', 'external_bank_accounts:pii:read'],
  ['external_wallets:read'],
  ['files:read', 'files:pii:read', 'files:execute'],
  ['invoices:read'],
  ['organizations:read', 'organizations:write'],
  ['organization_applications:execute'],
  [
    'identity_verifications:read',
    'identity_verifications:pii:read',
    'identity_verifications:execute',
  ],
  ['prices:read'],
  ['persona_sessions:execute'],
  ['quotes:read', 'quotes:execute'],
  ['subscriptions:execute', 'subscriptions:read', 'subscriptions:write'],
  ['subscription_events:read', 'subscription_events:execute'],
  ['trades:read', 'trades:execute'],
  ['transfers:read', 'transfers:write', 'transfers:execute'],
  ['users:read', 'users:write', 'users:execute'],
  ['workflows:read'],
]
  .flat()
  .map((a) => a.trim());
@Injectable()
export class BankAdaptor implements IOrganizationService {
  // Cybrid token data
  private readonly tokens: {
    [scope: string]: {
      accessToken: string;
      expiresIn: number;
    };
  } = {};

  // client credentials
  private readonly clientId: string = this.configService.get('cybrid.organizationClientId');
  private readonly clientSecret: string = this.configService.get('cybrid.organizationClientSecret');

  // global urls
  private readonly idApiUrl: string = this.configService.get('cybrid.idApiUrl');
  private readonly organizationApiUrl: string = this.configService.get('cybrid.organizationApiUrl');
  private readonly bankApiUrl: string = this.configService.get('cybrid.bank.url');

  // axios
  private readonly idApi: AxiosInstance = axios.create();

  // =====================================
  //          ✨ constructor
  // =====================================
  // 👇 env
  constructor(private readonly configService: ConfigService) {}

  // =====================================
  //          👍 Helper methods
  // =====================================

  // 🔑 to get access token
  private useIDApi(): AxiosInstance {
    this.idApi.defaults.baseURL = this.idApiUrl;
    this.idApi.defaults.headers.common['Content-Type'] = 'application/json';
    this.idApi.defaults.headers.common['accept-version'] = '2025-10-01';
    // don't use access token here

    return this.idApi;
  }
  private async getAccessToken(scope: string): Promise<string> {
    try {
      if (this.tokens[scope] && this.tokens[scope].expiresIn > Date.now())
        return this.tokens[scope].accessToken;

      // body
      const body = {
        grant_type: 'client_credentials',
        client_id: this.clientId,
        client_secret: this.clientSecret,
        scope,
      };

      // get access token
      const response = await this.useIDApi().post('/oauth/token', body);
      const { access_token, expires_in, token_type, created_at } = response.data;

      // calculate expiration
      this.tokens[scope] = {
        accessToken: [token_type, access_token].join(' '),
        expiresIn: (created_at + expires_in) * 1000,
      };

      // set data
      return this.tokens[scope].accessToken;
    } catch (e: any) {
      console.error(e.response?.data || e.message || e);
      console.error('Cybrid get access token error', { scope });
    }
  }

  private async getOrganizationConfig(ApiScope: string) {
    // Generate Scope
    const scope = actions
      .map((a) => a.trim())
      .map((a) => [ApiScope, a].join(':'))
      .filter((s) => GLOBAL_ORGANIZATIONS_SCOPES.includes(s));
    return new Organization.Configuration(
      await this.createConfiguration(scope, this.organizationApiUrl),
    );
  }
  private async getBankConfig(ApiScope: string) {
    // Generate Scope
    const scope = actions
      .map((a) => a.trim())
      .map((a) => [ApiScope, a].join(':'))
      .filter((s) => GLOBAL_ORGANIZATIONS_SCOPES.includes(s));
    return new Bank.Configuration(await this.createConfiguration(scope, this.bankApiUrl));
  }
  private async getIdConfig(ApiScope: string) {
    // Generate Scope
    const scope = actions
      .map((a) => a.trim())
      .map((a) => [ApiScope, a].join(':'))
      .filter((s) => GLOBAL_ORGANIZATIONS_SCOPES.includes(s));
    return new ID.Configuration(await this.createConfiguration(scope, this.idApiUrl));
  }

  private async createConfiguration(scope: string[] = [], basePath: string) {
    const accessToken = scope ? await this.getAccessToken(scope.join(' ')) : undefined;

    return {
      basePath,
      accessToken,
      middleware: [
        {
          pre: (req) => {
            req.headers['accept-version'] = '2025-10-01';
            req.headers['Authorization'] = accessToken;

            return req;
          },
        },
      ],
    };
  }

  // =====================================
  //          👇 Public methods
  // =====================================

  // =====================================
  //        📦 Organization PACKAGE
  // =====================================
  // =====================================
  //          🏦 Organization Api
  // =====================================

  async getOrganization(data: Organization.GetOrganizationRequest) {
    const config = await this.getOrganizationConfig('organizations');
    return await lastValueFrom(
      new Organization.OrganizationsOrganizationApi(config).getOrganization(data),
    );
  }
  async updateOrganization(data: Organization.UpdateOrganizationRequest) {
    const config = await this.getOrganizationConfig('organizations');
    return await lastValueFrom(
      new Organization.OrganizationsOrganizationApi(config).updateOrganization(data),
    );
  }

  // =====================================
  //   🎟️ Subscription Deliveries Api
  // =====================================
  async createSubscriptionDelivery(data: Organization.CreateSubscriptionDeliveryRequest) {
    const config = await this.getOrganizationConfig('organization_applications');
    return await lastValueFrom(
      new Organization.SubscriptionDeliveriesOrganizationApi(config).createSubscriptionDelivery(
        data,
      ),
    );
  }
  async getSubscriptionDelivery(data: Organization.GetSubscriptionDeliveryRequest) {
    const config = await this.getOrganizationConfig('organization_applications');
    return await lastValueFrom(
      new Organization.SubscriptionDeliveriesOrganizationApi(config).getSubscriptionDelivery(data),
    );
  }
  async listSubscriptionDeliveries(data: Organization.ListSubscriptionDeliveriesRequest) {
    const config = await this.getOrganizationConfig('organization_applications');
    return await lastValueFrom(
      new Organization.SubscriptionDeliveriesOrganizationApi(config).listSubscriptionDeliveries(
        data,
      ),
    );
  }

  // =====================================
  //   👰 Subscription Events Api
  // =====================================

  async getSubscriptionEvent(data: Organization.GetSubscriptionEventRequest) {
    const config = await this.getOrganizationConfig('subscription_events');
    return await lastValueFrom(
      new Organization.SubscriptionEventsOrganizationApi(config).getSubscriptionEvent(data),
    );
  }
  async listSubscriptionEvents(data: Organization.ListSubscriptionEventsRequest) {
    const config = await this.getOrganizationConfig('subscription_events');
    return await lastValueFrom(
      new Organization.SubscriptionEventsOrganizationApi(config).listSubscriptionEvents(data),
    );
  }

  // =====================================
  //   🎫 Subscriptions Api
  // =====================================

  async createSubscription(data: Organization.CreateSubscriptionRequest) {
    const config = await this.getOrganizationConfig('subscriptions');
    return await lastValueFrom(
      new Organization.SubscriptionsOrganizationApi(config).createSubscription(data),
    );
  }
  async getSubscription(data: Organization.GetSubscriptionRequest) {
    const config = await this.getOrganizationConfig('subscriptions');
    return await lastValueFrom(
      new Organization.SubscriptionsOrganizationApi(config).getSubscription(data),
    );
  }
  async listSubscriptions(data: Organization.ListSubscriptionsRequest) {
    const config = await this.getOrganizationConfig('subscriptions');
    return await lastValueFrom(
      new Organization.SubscriptionsOrganizationApi(config).listSubscriptions(data),
    );
  }
  async deleteSubscription(data: Organization.DeleteSubscriptionRequest) {
    const config = await this.getOrganizationConfig('subscriptions');
    return await lastValueFrom(
      new Organization.SubscriptionsOrganizationApi(config).deleteSubscription(data),
    );
  }
  // =====================================
  //          📦 Bank PACKAGE
  // =====================================

  // =====================================
  //          🏧 Bank Api
  // =====================================
  async listBanks(data: Bank.ListBanksRequest) {
    const config = await this.getBankConfig('banks');
    return await lastValueFrom(new Bank.BanksBankApi(config).listBanks(data));
  }
  async createBank(data: Bank.CreateBankRequest) {
    const config = await this.getBankConfig('banks');
    return await lastValueFrom(new Bank.BanksBankApi(config).createBank(data));
  }
  async getBank(data: Bank.GetBankRequest) {
    const config = await this.getBankConfig('banks');
    return await lastValueFrom(new Bank.BanksBankApi(config).getBank(data));
  }
  async updateBank(data: Bank.UpdateBankRequest) {
    const config = await this.getBankConfig('banks');
    return await lastValueFrom(new Bank.BanksBankApi(config).updateBank(data));
  }

  // =====================================
  //          📁 File Api
  // =====================================
  async createFile(data: Bank.CreateFileRequest) {
    const config = await this.getBankConfig('files');
    return await lastValueFrom(new Bank.FilesBankApi(config).createFile(data));
  }
  async getFile(data: Bank.GetFileRequest) {
    const config = await this.getBankConfig('files');
    return await lastValueFrom(new Bank.FilesBankApi(config).getFile(data));
  }
  async listFiles(data: Bank.PlatformFileListBankModel) {
    const config = await this.getBankConfig('files');
    return await lastValueFrom(new Bank.FilesBankApi(config).listFiles(data));
  }

  // =====================================
  //          💰 Price Api
  // =====================================
  async listPrices(data: Bank.ListPricesRequest) {
    const config = await this.getBankConfig('prices');
    return await lastValueFrom(new Bank.PricesBankApi(config).listPrices(data));
  }

  // =====================================
  //          💱 Assets Api
  // =====================================
  async listAssets(data: Bank.ListAssetsRequest) {
    const config = await this.getBankConfig('');
    return await lastValueFrom(new Bank.AssetsBankApi(config).listAssets(data));
  }

  // =====================================
  //          🫲 Quote Api
  // =====================================
  async createQuote(data: Bank.CreateQuoteRequest) {
    const config = await this.getBankConfig('quotes');
    return await lastValueFrom(new Bank.QuotesBankApi(config).createQuote(data));
  }
  async getQuote(data: Bank.GetQuoteRequest) {
    const config = await this.getBankConfig('quotes');
    return await lastValueFrom(new Bank.QuotesBankApi(config).getQuote(data));
  }
  async listQuotes(data: Bank.ListQuotesRequest) {
    const config = await this.getBankConfig('quotes');
    return await lastValueFrom(new Bank.QuotesBankApi(config).listQuotes(data));
  }

  // =====================================
  //          🪙 Trades Api
  // =====================================
  async createTrade(data: Bank.CreateTradeRequest) {
    const config = await this.getBankConfig('trades');
    return await lastValueFrom(new Bank.TradesBankApi(config).createTrade(data));
  }
  async getTrade(data: Bank.GetTradeRequest) {
    const config = await this.getBankConfig('trades');
    return await lastValueFrom(new Bank.TradesBankApi(config).getTrade(data));
  }
  async listTrades(data: Bank.ListTradesRequest) {
    const config = await this.getBankConfig('trades');
    return await lastValueFrom(new Bank.TradesBankApi(config).listTrades(data));
  }

  // =====================================
  //          💲 Symbols Api
  // =====================================
  async listSymbols() {
    const config = await this.getBankConfig('prices');
    return await lastValueFrom(new Bank.SymbolsBankApi(config).listSymbols());
  }

  // =====================================
  //          💰 Accounts Api
  // =====================================
  async createAccount(data: Bank.CreateAccountRequest) {
    const config = await this.getBankConfig('accounts');
    return await lastValueFrom(new Bank.AccountsBankApi(config).createAccount(data));
  }
  async getAccount(data: Bank.GetAccountRequest) {
    const config = await this.getBankConfig('accounts');
    return await lastValueFrom(new Bank.AccountsBankApi(config).getAccount(data));
  }
  async listAccounts(data: Bank.ListAccountsRequest) {
    const config = await this.getBankConfig('accounts');
    return await lastValueFrom(new Bank.AccountsBankApi(config).listAccounts(data));
  }
  // =====================================
  //          🫥 Invoices Api
  // =====================================
  async cancelInvoice(data: Bank.CancelInvoiceRequest) {
    const config = await this.getBankConfig('invoices');
    return await lastValueFrom(new Bank.InvoicesBankApi(config).cancelInvoice(data));
  }
  async createInvoice(data: Bank.CreateInvoiceRequest) {
    const config = await this.getBankConfig('invoices');
    return await lastValueFrom(new Bank.InvoicesBankApi(config).createInvoice(data));
  }
  async getInvoice(data: Bank.GetInvoiceRequest) {
    const config = await this.getBankConfig('invoices');
    return await lastValueFrom(new Bank.InvoicesBankApi(config).getInvoice(data));
  }
  async listInvoices(data: Bank.ListInvoicesRequest) {
    const config = await this.getBankConfig('invoices');
    return await lastValueFrom(new Bank.InvoicesBankApi(config).listInvoices(data));
  }

  // =====================================
  //          🧑 Customer Api
  // =====================================
  async createCustomer(data: Bank.CreateCustomerRequest) {
    const config = await this.getBankConfig('customers');
    return await lastValueFrom(new Bank.CustomersBankApi(config).createCustomer(data));
  }
  async getCustomer(data: Bank.GetCustomerRequest) {
    const config = await this.getBankConfig('customers');
    return await lastValueFrom(new Bank.CustomersBankApi(config).getCustomer(data));
  }
  async listCustomers(data: Bank.ListCustomersRequest) {
    const config = await this.getBankConfig('customers');
    return await lastValueFrom(new Bank.CustomersBankApi(config).listCustomers(data));
  }
  async updateCustomer(data: Bank.UpdateCustomerRequest) {
    const config = await this.getBankConfig('customers');
    return await lastValueFrom(new Bank.CustomersBankApi(config).updateCustomer(data));
  }

  // =====================================
  //          🫠 Workflow Api
  // =====================================
  async createWorkflow(data: Bank.CreateWorkflowRequest) {
    const config = await this.getBankConfig('workflows');
    return await lastValueFrom(new Bank.WorkflowsBankApi(config).createWorkflow(data));
  }
  async getWorkflow(data: Bank.GetWorkflowRequest) {
    const config = await this.getBankConfig('workflows');
    return await lastValueFrom(new Bank.WorkflowsBankApi(config).getWorkflow(data));
  }
  async listWorkflows(data: Bank.ListWorkflowsRequest) {
    const config = await this.getBankConfig('workflows');
    return await lastValueFrom(new Bank.WorkflowsBankApi(config).listWorkflows(data));
  }
  // =====================================
  //          🏹  Transfers Bank Api
  // =====================================
  async createTransfer(data: Bank.CreateTransferRequest) {
    const config = await this.getBankConfig('transfers');
    return await lastValueFrom(new Bank.TransfersBankApi(config).createTransfer(data));
  }
  async getTransfer(data: Bank.GetTransferRequest) {
    const config = await this.getBankConfig('transfers');
    return await lastValueFrom(new Bank.TransfersBankApi(config).getTransfer(data));
  }
  async listTransfers(data: Bank.ListTransfersRequest) {
    const config = await this.getBankConfig('transfers');
    return await lastValueFrom(new Bank.TransfersBankApi(config).listTransfers(data));
  }
  async updateTransfer(data: Bank.UpdateTransferRequest) {
    const config = await this.getBankConfig('transfers');
    return await lastValueFrom(new Bank.TransfersBankApi(config).updateTransfer(data));
  }

  // =====================================
  //    🪪 Identity Verifications Api
  // =====================================
  async createIdentityVerification(data: Bank.CreateIdentityVerificationRequest) {
    const config = await this.getBankConfig('identity_verifications');
    return await lastValueFrom(
      new Bank.IdentityVerificationsBankApi(config).createIdentityVerification(data),
    );
  }
  async getIdentityVerification(data: Bank.GetIdentityVerificationRequest) {
    const config = await this.getBankConfig('identity_verifications');
    return await lastValueFrom(
      new Bank.IdentityVerificationsBankApi(config).getIdentityVerification(data),
    );
  }
  async listIdentityVerifications(data: Bank.ListIdentityVerificationsRequest) {
    const config = await this.getBankConfig('identity_verifications');
    return await lastValueFrom(
      new Bank.IdentityVerificationsBankApi(config).listIdentityVerifications(data),
    );
  }

  // =====================================
  //    📩 Counterparties Verifications Api
  // =====================================
  async createCounterparty(data: Bank.CreateCounterpartyRequest) {
    const config = await this.getBankConfig('counterparties');
    return await lastValueFrom(new Bank.CounterpartiesBankApi(config).createCounterparty(data));
  }
  async listCounterparties(data: Bank.ListCounterpartiesRequest) {
    const config = await this.getBankConfig('counterparties');
    return await lastValueFrom(new Bank.CounterpartiesBankApi(config).listCounterparties(data));
  }
  async getCounterparty(data: Bank.GetCounterpartyRequest) {
    const config = await this.getBankConfig('counterparties');
    return await lastValueFrom(new Bank.CounterpartiesBankApi(config).getCounterparty(data));
  }

  // =====================================
  //      👮 Persona Sessions Api
  // =====================================
  async createPersonaSession(data: Bank.CreatePersonaSessionRequest) {
    const config = await this.getBankConfig('persona_sessions');
    return await lastValueFrom(new Bank.PersonaSessionsBankApi(config).createPersonaSession(data));
  }

  // =====================================
  //     🏳️ external bank accounts Api
  // =====================================
  async createExternalBankAccount(data: Bank.CreateExternalBankAccountRequest) {
    const config = await this.getBankConfig('external_bank_accounts');
    return await lastValueFrom(
      new Bank.ExternalBankAccountsBankApi(config).createExternalBankAccount(data),
    );
  }
  async deleteExternalBankAccount(data: Bank.DeleteExternalBankAccountRequest) {
    const config = await this.getBankConfig('external_bank_accounts');
    return await lastValueFrom(
      new Bank.ExternalBankAccountsBankApi(config).deleteExternalBankAccount(data),
    );
  }
  async getExternalBankAccount(data: Bank.GetExternalBankAccountRequest) {
    const config = await this.getBankConfig('external_bank_accounts');
    return await lastValueFrom(
      new Bank.ExternalBankAccountsBankApi(config).getExternalBankAccount(data),
    );
  }

  async listExternalBankAccounts(data: Bank.ListExternalBankAccountsRequest) {
    const config = await this.getBankConfig('external_bank_accounts');
    return await lastValueFrom(
      new Bank.ExternalBankAccountsBankApi(config).listExternalBankAccounts(data),
    );
  }
  async patchExternalBankAccount(data: Bank.PatchExternalBankAccountRequest) {
    const config = await this.getBankConfig('external_bank_accounts');
    return await lastValueFrom(
      new Bank.ExternalBankAccountsBankApi(config).patchExternalBankAccount(data),
    );
  }

  // =====================================
  //     🪙 Payment Instructions Api
  // =====================================
  async createPaymentInstruction(data: Bank.CreatePaymentInstructionRequest) {
    const config = await this.getBankConfig('invoices');
    return await lastValueFrom(
      new Bank.PaymentInstructionsBankApi(config).createPaymentInstruction(data),
    );
  }
  async getPaymentInstruction(data: Bank.GetPaymentInstructionRequest) {
    const config = await this.getBankConfig('invoices');
    return await lastValueFrom(
      new Bank.PaymentInstructionsBankApi(config).getPaymentInstruction(data),
    );
  }
  async listPaymentInstructions(data: Bank.ListPaymentInstructionsRequest) {
    const config = await this.getBankConfig('invoices');
    return await lastValueFrom(
      new Bank.PaymentInstructionsBankApi(config).listPaymentInstructions(data),
    );
  }

  // =====================================
  //     💸 External Wallets Api
  // =====================================
  async createExternalWallet(data: Bank.CreateExternalWalletRequest) {
    const config = await this.getBankConfig('external_wallets');
    return await lastValueFrom(new Bank.ExternalWalletsBankApi(config).createExternalWallet(data));
  }
  async deleteExternalWallet(data: Bank.DeleteExternalWalletRequest) {
    const config = await this.getBankConfig('external_wallets');
    return await lastValueFrom(new Bank.ExternalWalletsBankApi(config).deleteExternalWallet(data));
  }
  async getExternalWallet(data: Bank.GetExternalWalletRequest) {
    const config = await this.getBankConfig('external_wallets');
    return await lastValueFrom(new Bank.ExternalWalletsBankApi(config).getExternalWallet(data));
  }
  async listExternalWallets(data: Bank.ListExternalWalletsRequest) {
    const config = await this.getBankConfig('external_wallets');
    return await lastValueFrom(new Bank.ExternalWalletsBankApi(config).listExternalWallets(data));
  }

  // =====================================
  //     🅰️ Deposit Addresses Api
  // =====================================
  async createDepositAddress(data: Bank.CreateDepositAddressRequest) {
    const config = await this.getBankConfig('deposit_addresses');
    return await lastValueFrom(new Bank.DepositAddressesBankApi(config).createDepositAddress(data));
  }
  async getDepositAddress(data: Bank.GetDepositAddressRequest) {
    const config = await this.getBankConfig('deposit_addresses');
    return await lastValueFrom(new Bank.DepositAddressesBankApi(config).getDepositAddress(data));
  }
  async listDepositAddresses(data: Bank.ListDepositAddressesRequest) {
    const config = await this.getBankConfig('deposit_addresses');
    return await lastValueFrom(new Bank.DepositAddressesBankApi(config).listDepositAddresses(data));
  }

  // =====================================
  //     🏦 Deposit Bank Accounts Api
  // =====================================
  async createDepositBankAccount(data: Bank.CreateDepositBankAccountRequest) {
    const config = await this.getBankConfig('deposit_bank_accounts');
    return await lastValueFrom(
      new Bank.DepositBankAccountsBankApi(config).createDepositBankAccount(data),
    );
  }
  async getDepositBankAccount(data: Bank.GetDepositBankAccountRequest) {
    const config = await this.getBankConfig('deposit_bank_accounts');
    return await lastValueFrom(
      new Bank.DepositBankAccountsBankApi(config).getDepositBankAccount(data),
    );
  }
  async listDepositBankAccounts(data: Bank.ListDepositBankAccountsRequest) {
    const config = await this.getBankConfig('deposit_bank_accounts');
    return await lastValueFrom(
      new Bank.DepositBankAccountsBankApi(config).listDepositBankAccounts(data),
    );
  }

  // =====================================
  //          📦 ID PACKAGE
  // =====================================
  // =====================================
  //          🔑 Users Api
  // =====================================
  async createUser(data: ID.CreateUserRequest) {
    const config = await this.getIdConfig('users');
    return await lastValueFrom(new ID.UsersIdpApi(config).createUser(data));
  }
  async getUser(data: ID.GetUserRequest) {
    const config = await this.getIdConfig('users');
    return await lastValueFrom(new ID.UsersIdpApi(config).getUser(data));
  }
  async listUser(data: ID.ListUserRequest) {
    const config = await this.getIdConfig('users');
    return await lastValueFrom(new ID.UsersIdpApi(config).listUser(data));
  }
  async disableUser(data: ID.DisableUserRequest) {
    const config = await this.getIdConfig('users');
    return await lastValueFrom(new ID.UsersIdpApi(config).disableUser(data));
  }
  async updateUser(data: ID.UpdateUserRequest) {
    const config = await this.getIdConfig('users');
    return await lastValueFrom(new ID.UsersIdpApi(config).updateUser(data));
  }
  // =====================================
  //          🛂 Bank Applications Api
  // =====================================
  async createBankApplication(data: ID.CreateBankApplicationRequest) {
    const config = await this.getIdConfig('bank_applications');
    return await lastValueFrom(new ID.BankApplicationsIdpApi(config).createBankApplication(data));
  }
  async listBankApplications(data: ID.ListBankApplicationsRequest) {
    const config = await this.getIdConfig('bank_applications');
    return await lastValueFrom(new ID.BankApplicationsIdpApi(config).listBankApplications(data));
  }
  async deleteBankApplication(data: ID.DeleteBankApplicationRequest) {
    const config = await this.getIdConfig('bank_applications');
    return await lastValueFrom(new ID.BankApplicationsIdpApi(config).deleteBankApplication(data));
  }
  // =====================================
  //      🔐 Customer Applications Api
  // =====================================
  async createCustomerToken(data: ID.CreateCustomerTokenRequest) {
    const config = await this.getIdConfig('customers');
    return await lastValueFrom(new ID.CustomerTokensIdpApi(config).createCustomerToken(data));
  }

  // =====================================
  //    🔐 Organization Applications Api
  // =====================================
  async createOrganizationApplication(data: ID.CreateOrganizationApplicationRequest) {
    const config = await this.getIdConfig('organizations');
    return await lastValueFrom(
      new ID.OrganizationApplicationsIdpApi(config).createOrganizationApplication(data),
    );
  }
  async deleteOrganizationApplication(data: ID.DeleteOrganizationApplicationRequest) {
    const config = await this.getIdConfig('organizations');
    return await lastValueFrom(
      new ID.OrganizationApplicationsIdpApi(config).deleteOrganizationApplication(data),
    );
  }
  async listOrganizationApplications(data: ID.ListOrganizationApplicationsRequest) {
    const config = await this.getIdConfig('organizations');
    return await lastValueFrom(
      new ID.OrganizationApplicationsIdpApi(config).listOrganizationApplications(data),
    );
  }
}
