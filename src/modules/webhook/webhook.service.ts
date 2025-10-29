import { PostSubscriptionOrganizationModelTypeEnum } from '@cybrid/cybrid-api-organization-typescript';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as crypto from 'crypto';
import { Request } from 'express';
import { In, Like, Repository } from 'typeorm';
import { BANK_PROVIDER_SERVICE_KEY, IBankService } from '@/providers/cybrid/cybrid.interface';
import { CybridWebhookRequestDto } from './dto/cybrid-webhook.response.dto';
import {
  ListWebHooksResponseDto,
  ListWebhooksRequestDto,
  WebHookDto,
} from './dto/webhooks.request.dto';
import { WebhookEntity } from './entities/webhooks';

@Injectable()
export class WebhookService {
  private url = this.configService.get('cybrid.webhook_url');

  // constructor
  constructor(
    @Inject(BANK_PROVIDER_SERVICE_KEY)
    private readonly bankService: IBankService,

    private readonly configService: ConfigService,

    @InjectRepository(WebhookEntity)
    private readonly webhookRepository: Repository<WebhookEntity>,
  ) {}

  // create webhook
  async create(name: string): Promise<WebHookDto> {
    const webHook_db = await this.webhookRepository.findOneBy({ url: this.url });
    if (webHook_db) return webHook_db.transform();

    // create with cybrid
    const res = await this.bankService.organizationAdaptor.createSubscription({
      postSubscriptionOrganizationModel: {
        environment: this.configService.get('cybrid.environment'),
        name: name,
        type: PostSubscriptionOrganizationModelTypeEnum.Webhook,
        url: this.url,
      },
    });
    // save data
    const entity = this.webhookRepository.create(res);
    const db = await this.webhookRepository.save(entity);

    console.info('✅ Cybrid webHook Created', db.url);
    return db.transform();
  }

  // list webhook
  async list(query: ListWebhooksRequestDto): Promise<ListWebHooksResponseDto> {
    let guid = undefined;

    // get current data from my database
    if (query.id || query.name) {
      // get form data database
      const db_data = await this.webhookRepository.findOneBy({
        id: query.id,
        name: Like(query.name),
      });

      guid = db_data?.guid || undefined;
    }
    const response = await this.bankService.organizationAdaptor.listSubscriptions({
      environment: query.environment,
      guid: guid,
      perPage: query.per_page,
      state: query.state,
      page: query.page - 1,
    });

    const db_list = await this.webhookRepository.find({
      where: {
        guid: In(response.objects.map((item) => item.guid)),
      },
      skip: query.per_page * (query.page - 1),
      take: query.per_page,
      order: { createdAt: 'DESC' },
    });

    return {
      page: query.page,
      per_page: query.per_page,
      total: response.total,
      objects: db_list.map((item) => item.transform()),
      pagesCount: query.pageCount(response.total),
    };
  }

  async delete(id: string) {
    const { guid } = await this.webhookRepository.findOneByOrFail({ id });

    // delete from cybrid
    const res = await this.bankService.organizationAdaptor.deleteSubscription({
      subscriptionGuid: guid,
    });

    // delete from db
    await this.webhookRepository.delete({ id });

    return { guid, res };
  }

  async handleWebhook(req: Request, signature: string) {
    try {
      // https://docs.cybrid.xyz/docs/webhooks
      const rawBody = req.body;

      const data = await this.webhookRepository.findOneByOrFail({
        url: this.url,
      });

      const expectedSignature = crypto
        .createHmac('sha256', data.signing_key)
        .update(rawBody)
        .digest('hex');
      if (expectedSignature !== signature) return console.error({ message: 'Invalid signature' });

      // process webhook
      // https://docs.cybrid.xyz/docs/webhooks
      const body = rawBody.toString() as CybridWebhookRequestDto;

      const [to, state] = body.event_type.split('.');
      switch (to) {
        case 'identity_verification':
          const kyc = await this.webhookRepository.findOneBy({ guid: body.object_guid });
          kyc.state = state;
          await this.webhookRepository.save(kyc);
          break;

        default:
          console.error('please handel', to, 'with value', state);
      }
    } catch (error) {
      console.error({
        message: error.message,
        status: 400,
      });
    }
  }
}
