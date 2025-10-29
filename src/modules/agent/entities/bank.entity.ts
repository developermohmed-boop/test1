import { Column, Entity } from 'typeorm';
import { BaseEntity } from '@base/base.entity';

@Entity('Banks')
export class BankEntity extends BaseEntity {
  @Column()
  provider: string;

  @Column()
  name: string;

  @Column()
  country_code: string;

  @Column()
  guid: string;

  @Column()
  fiat_currency: string;
}
