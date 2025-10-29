import {
  ListSubscriptionsRequest,
  PostSubscriptionOrganizationModelEnvironmentEnum,
} from '@cybrid/cybrid-api-organization-typescript';
import { IsOptional } from 'class-validator';
import { BaseCollectionDto } from '@base/dto/collection.dto';
import { BasePageQueryParamsDto } from '@base/dto/page-query-params.dto';

export class WebHookDto {
  id: string;
  url: string;
  state: string;
  name: string;
}
export class ListWebhooksRequestDto
  extends BasePageQueryParamsDto
  implements ListSubscriptionsRequest
{
  @IsOptional()
  environment?: PostSubscriptionOrganizationModelEnvironmentEnum;

  @IsOptional()
  id?: string;

  @IsOptional()
  state?: string;

  @IsOptional()
  name?: string;
}

export class ListWebHooksResponseDto extends BaseCollectionDto(WebHookDto) {}
