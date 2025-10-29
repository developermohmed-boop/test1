import { UserEntity } from '@module/user/entities/user.entity';
import { Column, Entity, JoinColumn, OneToOne } from 'typeorm';
import { BaseEntity } from '@base/base.entity';

@Entity('identity verification')
export class KycEntity extends BaseEntity {
  @Column({ default: '' })
  state: string;

  @OneToOne(() => UserEntity, (user) => user.kyc, { onDelete: 'CASCADE' })
  @JoinColumn()
  user: UserEntity;

  @Column({ nullable: true })
  personaId: string;

  @Column()
  customerGuid: string;

  @Column()
  guid: string;
}
