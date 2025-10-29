import { PostAccountBankModelTypeEnum } from '@cybrid/cybrid-api-bank-typescript';
import { AgentEntity } from '@module/agent/entities/agent.entity';
import { KycEntity } from '@module/kyc/entities/kyc.entity';
import { UserEntity } from '@module/user/entities/user.entity';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BANK_PROVIDER_SERVICE_KEY, IBankService } from '@/providers/cybrid/cybrid.interface';
import { AccountDto } from './dto/account.dto';
import { CreateAccountDto } from './dto/create-account.dto';
import { AccountEntity } from './entities/account.entity';

@Injectable()
export class AccountsService {
  constructor(
    @Inject(BANK_PROVIDER_SERVICE_KEY)
    private readonly bankService: IBankService,

    // 👇 databases
    @InjectRepository(KycEntity)
    private readonly kycRepository: Repository<KycEntity>,

    @InjectRepository(AccountEntity)
    private readonly accountRepository: Repository<AccountEntity>,
  ) {}

  async createCustomerAccount(
    user: UserEntity | AgentEntity,
    data: CreateAccountDto,
  ): Promise<AccountDto> {
    const isAgent = !user['cybridCustomerId'];

    if (!isAgent) {
      // check for kyc verification
      const customerGuid = user['cybridCustomerId'];
      const kyc = await this.kycRepository.findOneBy({ customerGuid });

      // kyc is valid
      if (!(kyc && kyc.state == 'completed'))
        throw new BadRequestException("You'r KYC must be completed first");

      // user have an account
      const account = await this.accountRepository.findOne({
        where: { user: { id: user.id } },
      });

      if (account) return account.transform();
    }

    const response = await this.bankService.bankAdaptor.createAccount({
      postAccountBankModel: {
        name: data.name,
        asset: data.asset,
        type: data.type,
        customer_guid: isAgent ? undefined : user['cybridCustomerId'],
        labels: data.labels,
      },
    });

    // Create an address for this account
    const address =
      data.type == 'trading' ? await this.createDepositAddress(response.guid, data.labels) : '';

    // save in database
    const account = this.accountRepository.create({
      user: !isAgent ? (user as UserEntity) : undefined,
      agent: isAgent ? (user as AgentEntity) : undefined,
      guid: response.guid,
      type: response.type as PostAccountBankModelTypeEnum,
      asset: response.asset,
      name: response.name,
      labels: response.labels,
      address,
    });
    await this.accountRepository.save(account);

    return account.transform();
  }

  private async createDepositAddress(accountGuid: string, labels: string[] = undefined) {
    const res = await this.bankService.bankAdaptor.createDepositAddress({
      postDepositAddressBankModel: {
        account_guid: accountGuid,
        labels,
      },
    });

    // const result = await this.bankService.bankAdaptor.getDepositAddress({
    //   depositAddressGuid: res.guid,
    // });

    return res.guid;
  }
}
