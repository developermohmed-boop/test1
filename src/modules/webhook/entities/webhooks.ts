import { SubscriptionOrganizationModelTypeEnum } from '@cybrid/cybrid-api-organization-typescript';
import { Column, Entity } from 'typeorm';
import { BaseEntity } from '@/base/base.entity';
import { WebHookDto } from '../dto/webhooks.request.dto';

@Entity('webhooks')
export class WebhookEntity extends BaseEntity<WebHookDto> {
  @Column()
  name: string;

  @Column()
  state: string;

  @Column()
  url: string;

  @Column()
  guid: string;

  @Column()
  signing_key: string;

  @Column({ enum: SubscriptionOrganizationModelTypeEnum })
  type: SubscriptionOrganizationModelTypeEnum;

  @Column()
  environment: string;
}
