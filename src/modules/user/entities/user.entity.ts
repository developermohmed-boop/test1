import { AccountEntity } from '@module/accounts/entities/account.entity';
import { KycEntity } from '@module/kyc/entities/kyc.entity';
import { AfterLoad, BeforeUpdate, Column, Entity, OneToOne } from 'typeorm';
import { BaseEntity } from '@base/base.entity';
import { AppType, RegularRoles } from '@base/base.enum';
import { UserBusinessEntity } from './business.entity';

@Entity('users')
export class UserEntity extends BaseEntity {
  // =============================
  //              IDs
  // =============================
  @Column({ nullable: true })
  authProviderId: string;

  @Column({ nullable: true })
  cybridCustomerId: string; // ✅ store Cybrid customer GUID

  // =============================
  //       system confirmation
  // =============================

  @Column({ default: false, type: 'bool' })
  confirmationEmail: boolean;

  @Column({ default: false, type: 'bool' })
  confirmationPhone: boolean;

  // =============================
  //        personal info
  // =============================

  @Column({ unique: true, nullable: false })
  email: string;

  @Column({ unique: true, nullable: true })
  phone_number: string;

  // name
  @Column({ nullable: true })
  firstName: string;

  @Column({ nullable: true })
  middleName: string;

  @Column({ nullable: true })
  lastName: string;

  get fullName() {
    return [this.firstName, this.middleName, this.lastName].filter(Boolean).join(' ');
  }

  // dob
  @Column({ type: 'date', nullable: true })
  date_of_birth: Date;

  // address
  @Column({ nullable: true })
  region: string;

  @Column({ nullable: true })
  country: string;

  @Column({ nullable: true })
  city: string;

  @Column({ nullable: true })
  postcode: string;

  // =============================
  //           Relations
  // =============================

  @OneToOne(() => UserBusinessEntity, (businessInfo) => businessInfo.user, { nullable: true })
  businessInfo: UserBusinessEntity;

  @OneToOne(() => KycEntity, (kyc) => kyc.user)
  kyc: KycEntity;

  @OneToOne(() => AccountEntity, (account) => account.user)
  account: AccountEntity;

  // =============================
  //        Account types
  // =============================

  // account types
  @Column({ type: 'enum', enum: AppType, default: AppType.REGULAR })
  type: AppType;

  @Column({ type: 'enum', enum: RegularRoles, default: RegularRoles.INDIVIDUAL })
  role: RegularRoles;

  // =============================
  // ---------- methods ----------
  // =============================
  async setConfirmationEmail(newValue: boolean) {
    this.confirmationEmail = newValue;
    await this.save();
    return this;
  }
  async setConfirmationPhone(newValue: boolean) {
    this.confirmationPhone = newValue;

    await this.save();
    return this;
  }

  // ===========================
  // ---------- hooks ----------
  // ===========================
  // watch data changes
  private previousEmail: string;
  private previousPhone: string;

  @BeforeUpdate()
  checkChanges() {
    if (this.previousEmail && this.previousEmail !== this.email) this.confirmationEmail = false;
    if (this.previousPhone && this.previousPhone !== this.phone_number) {
      this.confirmationPhone = false;
    }
  }

  @AfterLoad()
  afterLoad() {
    // store old values when entity is loaded
    this.previousEmail = this.email;
    this.previousPhone = this.phone_number;
  }
}
