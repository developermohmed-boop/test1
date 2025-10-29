import { PostAccountBankModelTypeEnum } from '@cybrid/cybrid-api-bank-typescript';
import { AgentEntity } from '@module/agent/entities/agent.entity';
import { UserEntity } from '@module/user/entities/user.entity';
import { Column, Entity, ManyToOne } from 'typeorm';
import { BaseEntity } from '@base/base.entity';
import { AccountDto } from '../dto/account.dto';

@Entity('accounts')
export class AccountEntity extends BaseEntity<AccountDto> {
  @Column()
  guid: string;

  @Column({
    type: 'enum',
    enum: PostAccountBankModelTypeEnum,
    default: PostAccountBankModelTypeEnum.Fiat,
  })
  type: PostAccountBankModelTypeEnum;

  @Column('text', { array: true, default: [] })
  labels: string[];

  @Column()
  address: string;

  @Column({ type: 'varchar', default: '' })
  name: string;

  @Column({ type: 'varchar', default: '' })
  asset: string;

  @ManyToOne(() => UserEntity, (user) => user.account, { nullable: true })
  user?: UserEntity;

  @ManyToOne(() => AgentEntity, (agent) => agent.accounts, { nullable: true })
  agent?: AgentEntity;

  // ===========================
  //        methods
  // ===========================
  getUser(): AgentEntity | UserEntity | null {
    if (this.user) return this.user;
    if (this.agent) return this.agent;
    return null;
  }
}
