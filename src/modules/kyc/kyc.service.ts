import {
  PostIdentityVerificationBankModelExpectedBehavioursEnum,
  PostIdentityVerificationBankModelMethodEnum,
  PostIdentityVerificationBankModelTypeEnum,
} from '@cybrid/cybrid-api-bank-typescript';
import { UserDto } from '@module/user/dto/user.dto';
import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RegularRoles } from '@base/base.enum';
import { BANK_PROVIDER_SERVICE_KEY, IBankService } from '@/providers/cybrid/cybrid.interface';
import { KycDto } from './dto/kyc.dto';
import { KycEntity } from './entities/kyc.entity';

@Injectable()
export class KycService {
  constructor(
    // 👇 databases
    @InjectRepository(KycEntity)
    private readonly kycRepository: Repository<KycEntity>,

    // 👇 services
    @Inject(BANK_PROVIDER_SERVICE_KEY)
    private readonly bankService: IBankService,
  ) {}

  async createKyc(user: UserDto): Promise<KycDto> {
    const isBusiness = user.role === RegularRoles.BUSINESS;
    const db_kyc = await this.kycRepository.findOneBy({ customerGuid: user.cybridCustomerId });
    if (db_kyc) await this.findOne(user.cybridCustomerId);

    // 🧩 Step 1: Create a sandbox identity verification
    const verification = await this.bankService.bankAdaptor.createIdentityVerification({
      postIdentityVerificationBankModel: {
        customer_guid: user.cybridCustomerId,
        type: PostIdentityVerificationBankModelTypeEnum.Kyc,

        method: isBusiness
          ? PostIdentityVerificationBankModelMethodEnum.AttestedBusinessRegistration
          : PostIdentityVerificationBankModelMethodEnum.IdAndSelfie,

        // 📘 Note: The expected_behaviours is available in the sandbox
        // https://docs.cybrid.xyz/docs/verifying-a-customer#note-the-expected_behaviours-is-available-in-the-sandbox-to-specify-how-you-want-the-verification-to-be-returned-this-is-helpful-in-testing-successfailure-scenarios-the-expected_behaviour-key-can-be-removed-completely-for-normal-operation-or-the-array-can-include-passed_immediately-or-failed_immediately-for-testing-purposes
        expected_behaviours: [
          PostIdentityVerificationBankModelExpectedBehavioursEnum.PassedImmediately,
        ],
      },
    });

    // save in database
    const kyc = this.kycRepository.create({
      customerGuid: user.cybridCustomerId,
      state: verification.state,
      guid: verification.guid,
      user,
    });

    await this.kycRepository.save(kyc);

    return kyc.transform();
  }

  async findOne(customer_guid: string) {
    const kyc = await this.kycRepository.findOneBy({ customerGuid: customer_guid });
    const result = await this.bankService.bankAdaptor.getIdentityVerification({
      includePii: true,
      identityVerificationGuid: kyc.guid,
    });

    kyc.state = result.state;
    kyc.personaId = result.persona_inquiry_id;

    await this.kycRepository.save(kyc);
    return kyc.transform();
  }
}
