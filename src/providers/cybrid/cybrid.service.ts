import {
  PostBankBankModelFeaturesEnum,
  PostBankBankModelTypeEnum,
} from '@cybrid/cybrid-api-bank-typescript';
import { BankEntity } from '@module/agent/entities/bank.entity';
import { WebhookService } from '@module/webhook/webhook.service';
import { Inject, Injectable, forwardRef } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BankAdaptor } from './adaptors/cybrid.bank.adaptor';
import { OrganizationAdaptor } from './adaptors/cybrid.organization.adaptor';
import { IBankService } from './cybrid.interface';

@Injectable()
export class CybridService implements IBankService {
  constructor(
    // 👇 Adaptors
    readonly organizationAdaptor: OrganizationAdaptor,
    readonly bankAdaptor: BankAdaptor,

    @Inject(forwardRef(() => WebhookService))
    private readonly webhookService: WebhookService,

    // 👇 databases
    @InjectRepository(BankEntity)
    private readonly bankRepository: Repository<BankEntity>,

    // 👇 env
    private readonly configService: ConfigService,
  ) {
    this.createInitBank('USD', 'US');
    this.createInitBank('CAD', 'CA');
  }

  private async createInitBank(currency: 'USD' | 'CAD', country_code: 'US' | 'CA') {
    // if i have bank in database return it
    const database_bank = await this.bankRepository.findOneBy({ fiat_currency: currency });

    // create a new bank
    const cybrid_bank =
      database_bank ||
      (await this.organizationAdaptor.createBank({
        postBankBankModel: {
          name: `${currency} created by Jaudi Core-api`,
          features: [
            PostBankBankModelFeaturesEnum.BusinessCustomers,
            PostBankBankModelFeaturesEnum.IndividualCustomers,
            PostBankBankModelFeaturesEnum.KycIdentityVerifications,
          ],
          supported_country_codes: [country_code],
          supported_fiat_account_assets: [currency],
          type: PostBankBankModelTypeEnum.Sandbox,
          supported_trading_symbols: [],
        },
      }));

    // save this bank in database and return it
    const db_bank = this.bankRepository.create({
      provider: 'cybrid',
      name: currency,
      country_code,
      fiat_currency: currency,
      guid: cybrid_bank.guid,
    });

    await db_bank.save();
    console.info(`CYBRID_${currency}_BANK_ID=`, cybrid_bank.guid);
    this.configService.set(`cybrid.bank.${currency}.guid`, cybrid_bank.guid);

    this.webhookService.create('[Cybrid , Jaudi] | ' + currency);

    return db_bank;
  }
}
