// ════════════════════════════════════════════════════════════════════════
// 📄 USER.SERVICE.TS - Complete File
// ════════════════════════════════════════════════════════════════════════
import {
  PostCustomerBankModelTypeEnum,
  PostIdentityVerificationBankModelExpectedBehavioursEnum,
  PostIdentityVerificationBankModelMethodEnum,
  PostIdentityVerificationBankModelTypeEnum,
} from '@cybrid/cybrid-api-bank-typescript';
import { AuthService } from '@module/auth/auth.service';
import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RegularRoles } from '@base/base.enum';
import { BANK_PROVIDER_SERVICE_KEY, IBankService } from '@/providers/cybrid/cybrid.interface';
import { CreateBusinessInfoDto, UpdateBusinessInfoDto } from './dto/business-info.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserDto } from './dto/user.dto';
import { UserBusinessEntity } from './entities/business.entity';
import { UserEntity } from './entities/user.entity';

@Injectable()
export class UserService {
  constructor(
    private readonly authService: AuthService,

    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,

    @InjectRepository(UserBusinessEntity)
    private readonly userBusinessRepository: Repository<UserBusinessEntity>,

    @Inject(BANK_PROVIDER_SERVICE_KEY)
    private readonly bankService: IBankService,
  ) {}

  // ────────────────────────────────
  // 🧩 BASIC USER MANAGEMENT
  // ────────────────────────────────
  async updateUser(data: UpdateUserDto, user: UserDto, token: string) {
    if (data.email && data.email !== user.email)
      await this.authService.updateUserAttributes({ email: data.email }, token);

    if (data.phone_number && data.phone_number !== user.phone_number)
      await this.authService.updateUserAttributes({ phone_number: data.phone_number }, token);

    if (data.password)
      await this.authService.changePassword(token, data.password, data.old_password);

    delete data.password;
    delete data.old_password;

    const db_user = await this.userRepository.findOne({ where: { id: user.id } });
    if (!db_user) throw new Error('User not found');

    Object.assign(db_user, data);
    await this.userRepository.save(db_user);
    return db_user;
  }

  resendCode(token: string, AttributeName: 'phone_number' | 'email') {
    return this.authService.getUserAttributeVerificationCode(token, AttributeName);
  }

  async createBusinessInfo(data: CreateBusinessInfoDto, user: UserDto) {
    const where = { user: { id: user.id } };
    const userBusiness = await this.userBusinessRepository.findOne({ where });
    if (userBusiness) throw new Error('Business info already exists try to update.');

    return this.userBusinessRepository.save({ ...data, user });
  }

  async updateBusinessInfo(data: UpdateBusinessInfoDto, user: UserDto) {
    const where = { user: { id: user.id } };
    const userBusiness = await this.userBusinessRepository.findOne({ where });
    if (!userBusiness) throw new Error('Business info not found! create one first.');

    await this.userBusinessRepository.update(where, data);
    return this.userBusinessRepository.findOne({ where });
  }

  async verifyUserAttribute(token: string, code: string, AttributeName: 'phone_number' | 'email') {
    return this.authService.verifyUserAttribute(token, code, AttributeName);
  }

  // ────────────────────────────────
  // 🏦 CYBRID INTEGRATION
  // ────────────────────────────────

  async createCustomerInCybrid(user: UserDto): Promise<UserDto> {
    if (user.cybridCustomerId) return user;

    // Map RegularRoles to Cybrid enum
    const roleMap: Record<RegularRoles, PostCustomerBankModelTypeEnum> = {
      [RegularRoles.BUSINESS]: PostCustomerBankModelTypeEnum.Business,
      [RegularRoles.INDIVIDUAL]: PostCustomerBankModelTypeEnum.Individual,
    };

    const type = roleMap[user.role] || PostCustomerBankModelTypeEnum.Individual;

    const result = await this.bankService.bankAdaptor.createCustomer({
      postCustomerBankModel: { type },
    });
    user.cybridCustomerId = result.guid;

    await this.userRepository.save(user);
    return user.transform();
  }

  async getCybridCustomer(user: UserDto) {
    if (!user.cybridCustomerId) return this.createCustomerInCybrid(user);
    const result = await this.bankService.bankAdaptor.getCustomer({
      includePii: true,
      customerGuid: user.cybridCustomerId,
    });

    return result;
  }

  async getCustomerAccounts(user: UserDto) {
    const dbUser = await this.userRepository.findOne({ where: { id: user.id } });
    if (!dbUser?.cybridCustomerId) throw new Error('User not yet registered as Cybrid customer.');

    return this.bankService.bankAdaptor.listAccounts({
      customerGuid: dbUser.cybridCustomerId,
    });
  }

  // for sandbox
  async runKYCVerification(customerGuid: string, isBusiness = false) {
    try {
      // 🧩 Step 1: Create a sandbox identity verification
      const verification = await this.bankService.bankAdaptor.createIdentityVerification({
        postIdentityVerificationBankModel: {
          customer_guid: customerGuid,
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

      const verificationGuid = verification.guid;

      // 🧩 Step 2: (Optional) Fetch the latest verification state don't
      return await this.bankService.bankAdaptor.getIdentityVerification({
        identityVerificationGuid: verificationGuid,
      });
    } catch (error: any) {
      console.error('❌ Sandbox verification failed:', error?.response?.data || error?.message);

      throw new HttpException(
        error?.response?.data?.message || 'Failed to complete sandbox verification.',
        HttpStatus.BAD_GATEWAY,
      );
    }
  }

  async getCustomerKycStatus(user: UserDto) {
    const customer = await this.bankService.bankAdaptor.getCustomer({
      customerGuid: user.cybridCustomerId,
      includePii: true,
    });

    return {
      kycStatus: customer.state || 'unknown',
      customerGuid: customer.guid,
    };
  }
}
