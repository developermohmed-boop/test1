import * as Bank from '@cybrid/cybrid-api-bank-typescript';
import * as ID from '@cybrid/cybrid-api-id-typescript';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';
import { lastValueFrom } from 'rxjs';
import { CybridException } from '../cybrid.exception';
import { IBankProviderService } from '../cybrid.interface';

// https://Bank.sandbox.cybrid.app/api/schema/swagger-ui/index.html
// this all Scopes for Bank
const actions = ['read', 'pii:read', 'write', 'execute'];
const GLOBAL_ORGANIZATIONS_SCOPES = [
  // sorted form A ⬇️ Z
  ['accounts:read', 'accounts:execute'],
  ['banks:read', 'banks:write'],
  ['bank_applications:execute'],
  [
    'counterparties:read',
    'counterparties:pii:read',
    'counterparties:write',
    'counterparties:execute',
  ],
  ['customers:read', 'customers:pii:read', 'customers:write', 'customers:execute'],
  ['deposit_addresses:read', 'deposit_addresses:execute'],
  ['deposit_bank_accounts:read', 'deposit_bank_accounts:execute'],
  [
    'external_bank_accounts:read',
    'external_bank_accounts:pii:read',
    'external_bank_accounts:write',
    'external_bank_accounts:execute',
  ],
  ['external_wallets:read', 'external_wallets:execute'],
  ['files:read', 'files:pii:read', 'files:execute'],
  [
    'identity_verifications:read',
    'identity_verifications:pii:read',
    'identity_verifications:write',
    'identity_verifications:execute',
  ],
  ['invoices:read', 'invoices:write', 'invoices:execute'],
  ['persona_sessions:execute'],
  ['prices:read'],
  ['quotes:read', 'quotes:execute'],
  ['trades:execute', 'trades:read'],
  ['transfers:execute', 'transfers:read', 'transfers:write'],
  ['workflows:read', 'workflows:execute'],
]
  .flat()
  .map((a) => a.trim());

@Injectable()
export class BankAdaptor implements IBankProviderService {
  // Cybrid token data
  private readonly tokens: {
    [scope: string]: {
      accessToken: string;
      expiresIn: number;
    };
  } = {};

  private clientId: string;
  private clientSecret: string;
  // global urls
  private readonly idApiUrl: string = this.configService.get('cybrid.idApiUrl');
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
    this.idApi.defaults.headers.common['accept-version'] = '2025-06-01';
    // don't use access token here

    return this.idApi;
  }
  private async getAccessToken(scope: string): Promise<string> {
    try {
      if (this.tokens[this.clientId] && this.tokens[this.clientId][scope].expiresIn > Date.now())
        return this.tokens[this.clientId][scope].accessToken;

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
      this.tokens[this.clientId][scope] = {
        accessToken: [token_type, access_token].join(' '),
        expiresIn: (created_at + expires_in) * 1000,
      };

      // set data
      return this.tokens[this.clientId][scope].accessToken;
    } catch (e: any) {
      console.error(e.response?.data || e.message || e);
      console.error('Cybrid get access token error', { scope });
    }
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
            req.headers['accept-version'] = '2025-06-01';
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
  //          📦 Bank PACKAGE
  // =====================================

  // =====================================
  //          🏧 Bank Api
  // =====================================

  async setCredentials(clientId: string, clientSecret: string) {
    this.clientId = clientId;
    this.clientSecret = clientSecret;
  }

  async listBanks(data: Bank.ListBanksRequest) {
    try {
      const config = await this.getBankConfig('banks');
      return await lastValueFrom(new Bank.BanksBankApi(config).listBanks(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async getBank(data: Bank.GetBankRequest) {
    try {
      const config = await this.getBankConfig('banks');
      return await lastValueFrom(new Bank.BanksBankApi(config).getBank(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async updateBank(data: Bank.UpdateBankRequest) {
    try {
      const config = await this.getBankConfig('banks');
      return await lastValueFrom(new Bank.BanksBankApi(config).updateBank(data));
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //          📁 File Api
  // =====================================
  async createFile(data: Bank.CreateFileRequest) {
    try {
      const config = await this.getBankConfig('files');
      return await lastValueFrom(new Bank.FilesBankApi(config).createFile(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async getFile(data: Bank.GetFileRequest) {
    try {
      const config = await this.getBankConfig('files');
      return await lastValueFrom(new Bank.FilesBankApi(config).getFile(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async listFiles(data: Bank.PlatformFileListBankModel) {
    try {
      const config = await this.getBankConfig('files');
      return await lastValueFrom(new Bank.FilesBankApi(config).listFiles(data));
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //          💰 Price Api
  // =====================================
  async listPrices(data: Bank.ListPricesRequest) {
    try {
      const config = await this.getBankConfig('prices');
      return await lastValueFrom(new Bank.PricesBankApi(config).listPrices(data));
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //          💱 Assets Api
  // =====================================
  async listAssets(data: Bank.ListAssetsRequest) {
    try {
      const config = await this.getBankConfig('');
      return await lastValueFrom(new Bank.AssetsBankApi(config).listAssets(data));
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //          🫲 Quote Api
  // =====================================
  async createQuote(data: Bank.CreateQuoteRequest) {
    try {
      const config = await this.getBankConfig('quotes');
      return await lastValueFrom(new Bank.QuotesBankApi(config).createQuote(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async getQuote(data: Bank.GetQuoteRequest) {
    try {
      const config = await this.getBankConfig('quotes');
      return await lastValueFrom(new Bank.QuotesBankApi(config).getQuote(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async listQuotes(data: Bank.ListQuotesRequest) {
    try {
      const config = await this.getBankConfig('quotes');
      return await lastValueFrom(new Bank.QuotesBankApi(config).listQuotes(data));
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //          🪙 Trades Api
  // =====================================
  async createTrade(data: Bank.CreateTradeRequest) {
    try {
      const config = await this.getBankConfig('trades');
      return await lastValueFrom(new Bank.TradesBankApi(config).createTrade(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async getTrade(data: Bank.GetTradeRequest) {
    try {
      const config = await this.getBankConfig('trades');
      return await lastValueFrom(new Bank.TradesBankApi(config).getTrade(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async listTrades(data: Bank.ListTradesRequest) {
    try {
      const config = await this.getBankConfig('trades');
      return await lastValueFrom(new Bank.TradesBankApi(config).listTrades(data));
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //          💲 Symbols Api
  // =====================================
  async listSymbols() {
    try {
      const config = await this.getBankConfig('prices');
      return await lastValueFrom(new Bank.SymbolsBankApi(config).listSymbols());
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //          💰 Accounts Api
  // =====================================
  async createAccount(data: Bank.CreateAccountRequest) {
    try {
      const config = await this.getBankConfig('accounts');
      return await lastValueFrom(new Bank.AccountsBankApi(config).createAccount(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async getAccount(data: Bank.GetAccountRequest) {
    try {
      const config = await this.getBankConfig('accounts');
      return await lastValueFrom(new Bank.AccountsBankApi(config).getAccount(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async listAccounts(data: Bank.ListAccountsRequest) {
    try {
      const config = await this.getBankConfig('accounts');
      return await lastValueFrom(new Bank.AccountsBankApi(config).listAccounts(data));
    } catch (err) {
      CybridException(err);
    }
  }
  // =====================================
  //          🫥 Invoices Api
  // =====================================
  async cancelInvoice(data: Bank.CancelInvoiceRequest) {
    try {
      const config = await this.getBankConfig('invoices');
      return await lastValueFrom(new Bank.InvoicesBankApi(config).cancelInvoice(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async createInvoice(data: Bank.CreateInvoiceRequest) {
    try {
      const config = await this.getBankConfig('invoices');
      return await lastValueFrom(new Bank.InvoicesBankApi(config).createInvoice(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async getInvoice(data: Bank.GetInvoiceRequest) {
    try {
      const config = await this.getBankConfig('invoices');
      return await lastValueFrom(new Bank.InvoicesBankApi(config).getInvoice(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async listInvoices(data: Bank.ListInvoicesRequest) {
    try {
      const config = await this.getBankConfig('invoices');
      return await lastValueFrom(new Bank.InvoicesBankApi(config).listInvoices(data));
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //          🧑 Customer Api
  // =====================================
  async createCustomer(data: Bank.CreateCustomerRequest) {
    try {
      const config = await this.getBankConfig('customers');
      return await lastValueFrom(new Bank.CustomersBankApi(config).createCustomer(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async getCustomer(data: Bank.GetCustomerRequest) {
    try {
      const config = await this.getBankConfig('customers');
      return await lastValueFrom(new Bank.CustomersBankApi(config).getCustomer(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async listCustomers(data: Bank.ListCustomersRequest) {
    try {
      const config = await this.getBankConfig('customers');
      return await lastValueFrom(new Bank.CustomersBankApi(config).listCustomers(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async updateCustomer(data: Bank.UpdateCustomerRequest) {
    try {
      const config = await this.getBankConfig('customers');
      return await lastValueFrom(new Bank.CustomersBankApi(config).updateCustomer(data));
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //          🫠 Workflow Api
  // =====================================
  async createWorkflow(data: Bank.CreateWorkflowRequest) {
    try {
      const config = await this.getBankConfig('workflows');
      return await lastValueFrom(new Bank.WorkflowsBankApi(config).createWorkflow(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async getWorkflow(data: Bank.GetWorkflowRequest) {
    try {
      const config = await this.getBankConfig('workflows');
      return await lastValueFrom(new Bank.WorkflowsBankApi(config).getWorkflow(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async listWorkflows(data: Bank.ListWorkflowsRequest) {
    try {
      const config = await this.getBankConfig('workflows');
      return await lastValueFrom(new Bank.WorkflowsBankApi(config).listWorkflows(data));
    } catch (err) {
      CybridException(err);
    }
  }
  // =====================================
  //          🏹  Transfers Bank Api
  // =====================================
  async createTransfer(data: Bank.CreateTransferRequest) {
    try {
      const config = await this.getBankConfig('transfers');
      return await lastValueFrom(new Bank.TransfersBankApi(config).createTransfer(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async getTransfer(data: Bank.GetTransferRequest) {
    try {
      const config = await this.getBankConfig('transfers');
      return await lastValueFrom(new Bank.TransfersBankApi(config).getTransfer(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async listTransfers(data: Bank.ListTransfersRequest) {
    try {
      const config = await this.getBankConfig('transfers');
      return await lastValueFrom(new Bank.TransfersBankApi(config).listTransfers(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async updateTransfer(data: Bank.UpdateTransferRequest) {
    try {
      const config = await this.getBankConfig('transfers');
      return await lastValueFrom(new Bank.TransfersBankApi(config).updateTransfer(data));
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //    🪪 Identity Verifications Api
  // =====================================
  async createIdentityVerification(data: Bank.CreateIdentityVerificationRequest) {
    try {
      const config = await this.getBankConfig('identity_verifications');
      return await lastValueFrom(
        new Bank.IdentityVerificationsBankApi(config).createIdentityVerification(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }
  async getIdentityVerification(data: Bank.GetIdentityVerificationRequest) {
    try {
      const config = await this.getBankConfig('identity_verifications');
      return await lastValueFrom(
        new Bank.IdentityVerificationsBankApi(config).getIdentityVerification(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }
  async listIdentityVerifications(data: Bank.ListIdentityVerificationsRequest) {
    try {
      const config = await this.getBankConfig('identity_verifications');
      return await lastValueFrom(
        new Bank.IdentityVerificationsBankApi(config).listIdentityVerifications(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //    📩 Counterparties Verifications Api
  // =====================================
  async createCounterparty(data: Bank.CreateCounterpartyRequest) {
    try {
      const config = await this.getBankConfig('counterparties');
      return await lastValueFrom(new Bank.CounterpartiesBankApi(config).createCounterparty(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async listCounterparties(data: Bank.ListCounterpartiesRequest) {
    try {
      const config = await this.getBankConfig('counterparties');
      return await lastValueFrom(new Bank.CounterpartiesBankApi(config).listCounterparties(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async getCounterparty(data: Bank.GetCounterpartyRequest) {
    try {
      const config = await this.getBankConfig('counterparties');
      return await lastValueFrom(new Bank.CounterpartiesBankApi(config).getCounterparty(data));
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //      👮 Persona Sessions Api
  // =====================================
  async createPersonaSession(data: Bank.CreatePersonaSessionRequest) {
    try {
      const config = await this.getBankConfig('persona_sessions');
      return await lastValueFrom(
        new Bank.PersonaSessionsBankApi(config).createPersonaSession(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //     🏳️ external bank accounts Api
  // =====================================
  async createExternalBankAccount(data: Bank.CreateExternalBankAccountRequest) {
    try {
      const config = await this.getBankConfig('external_bank_accounts');
      return await lastValueFrom(
        new Bank.ExternalBankAccountsBankApi(config).createExternalBankAccount(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }
  async deleteExternalBankAccount(data: Bank.DeleteExternalBankAccountRequest) {
    try {
      const config = await this.getBankConfig('external_bank_accounts');
      return await lastValueFrom(
        new Bank.ExternalBankAccountsBankApi(config).deleteExternalBankAccount(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }
  async getExternalBankAccount(data: Bank.GetExternalBankAccountRequest) {
    try {
      const config = await this.getBankConfig('external_bank_accounts');
      return await lastValueFrom(
        new Bank.ExternalBankAccountsBankApi(config).getExternalBankAccount(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }
  async listExternalBankAccounts(data: Bank.ListExternalBankAccountsRequest) {
    try {
      const config = await this.getBankConfig('external_bank_accounts');
      return await lastValueFrom(
        new Bank.ExternalBankAccountsBankApi(config).listExternalBankAccounts(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }
  async patchExternalBankAccount(data: Bank.PatchExternalBankAccountRequest) {
    try {
      const config = await this.getBankConfig('external_bank_accounts');
      return await lastValueFrom(
        new Bank.ExternalBankAccountsBankApi(config).patchExternalBankAccount(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //     🪙 Payment Instructions Api
  // =====================================
  async createPaymentInstruction(data: Bank.CreatePaymentInstructionRequest) {
    try {
      const config = await this.getBankConfig('invoices');
      return await lastValueFrom(
        new Bank.PaymentInstructionsBankApi(config).createPaymentInstruction(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }
  async getPaymentInstruction(data: Bank.GetPaymentInstructionRequest) {
    try {
      const config = await this.getBankConfig('invoices');
      return await lastValueFrom(
        new Bank.PaymentInstructionsBankApi(config).getPaymentInstruction(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }
  async listPaymentInstructions(data: Bank.ListPaymentInstructionsRequest) {
    try {
      const config = await this.getBankConfig('invoices');
      return await lastValueFrom(
        new Bank.PaymentInstructionsBankApi(config).listPaymentInstructions(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //     💸 External Wallets Api
  // =====================================
  async createExternalWallet(data: Bank.CreateExternalWalletRequest) {
    try {
      const config = await this.getBankConfig('external_wallets');
      return await lastValueFrom(
        new Bank.ExternalWalletsBankApi(config).createExternalWallet(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }
  async deleteExternalWallet(data: Bank.DeleteExternalWalletRequest) {
    try {
      const config = await this.getBankConfig('external_wallets');
      return await lastValueFrom(
        new Bank.ExternalWalletsBankApi(config).deleteExternalWallet(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }
  async getExternalWallet(data: Bank.GetExternalWalletRequest) {
    try {
      const config = await this.getBankConfig('external_wallets');
      return await lastValueFrom(new Bank.ExternalWalletsBankApi(config).getExternalWallet(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async listExternalWallets(data: Bank.ListExternalWalletsRequest) {
    try {
      const config = await this.getBankConfig('external_wallets');
      return await lastValueFrom(new Bank.ExternalWalletsBankApi(config).listExternalWallets(data));
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //     🅰️ Deposit Addresses Api
  // =====================================
  async createDepositAddress(data: Bank.CreateDepositAddressRequest) {
    try {
      const config = await this.getBankConfig('deposit_addresses');
      return await lastValueFrom(
        new Bank.DepositAddressesBankApi(config).createDepositAddress(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }
  async getDepositAddress(data: Bank.GetDepositAddressRequest) {
    try {
      const config = await this.getBankConfig('deposit_addresses');
      return await lastValueFrom(new Bank.DepositAddressesBankApi(config).getDepositAddress(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async listDepositAddresses(data: Bank.ListDepositAddressesRequest) {
    try {
      const config = await this.getBankConfig('deposit_addresses');
      return await lastValueFrom(
        new Bank.DepositAddressesBankApi(config).listDepositAddresses(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //     🏦 Deposit Bank Accounts Api
  // =====================================
  async createDepositBankAccount(data: Bank.CreateDepositBankAccountRequest) {
    try {
      const config = await this.getBankConfig('deposit_bank_accounts');
      return await lastValueFrom(
        new Bank.DepositBankAccountsBankApi(config).createDepositBankAccount(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }
  async getDepositBankAccount(data: Bank.GetDepositBankAccountRequest) {
    try {
      const config = await this.getBankConfig('deposit_bank_accounts');
      return await lastValueFrom(
        new Bank.DepositBankAccountsBankApi(config).getDepositBankAccount(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }
  async listDepositBankAccounts(data: Bank.ListDepositBankAccountsRequest) {
    try {
      const config = await this.getBankConfig('deposit_bank_accounts');
      return await lastValueFrom(
        new Bank.DepositBankAccountsBankApi(config).listDepositBankAccounts(data),
      );
    } catch (err) {
      CybridException(err);
    }
  }

  // =====================================
  //          📦 ID PACKAGE
  // =====================================
  // =====================================
  //          🛂 Bank Applications Api
  // =====================================
  async createBankApplication(data: ID.CreateBankApplicationRequest) {
    try {
      const config = await this.getIdConfig('bank_applications');
      return await lastValueFrom(new ID.BankApplicationsIdpApi(config).createBankApplication(data));
    } catch (err) {
      CybridException(err);
    }
  }
  async deleteBankApplication(data: ID.DeleteBankApplicationRequest) {
    try {
      const config = await this.getIdConfig('bank_applications');
      return await lastValueFrom(new ID.BankApplicationsIdpApi(config).deleteBankApplication(data));
    } catch (err) {
      CybridException(err);
    }
  }
  // =====================================
  //      🔐 Customer Applications Api
  // =====================================
  async createCustomerToken(data: ID.CreateCustomerTokenRequest) {
    try {
      const config = await this.getIdConfig('customers');
      return await lastValueFrom(new ID.CustomerTokensIdpApi(config).createCustomerToken(data));
    } catch (err) {
      CybridException(err);
    }
  }
}
