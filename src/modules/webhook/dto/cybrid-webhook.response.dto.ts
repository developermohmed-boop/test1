import { PostSubscriptionOrganizationModelEnvironmentEnum } from '@cybrid/cybrid-api-organization-typescript';

export enum WebhookEventEnum {
  TradeStoring = 'trade.storing',
  TradePending = 'trade.pending',
  TradeCancelled = 'trade.cancelled',
  TradeCompleted = 'trade.completed',
  TradeSettling = 'trade.settling',
  TradeFailed = 'trade.failed',

  TransferStoring = 'transfer.storing',
  TransferPending = 'transfer.pending',
  TransferReviewing = 'transfer.reviewing',
  TransferCompleted = 'transfer.completed',
  TransferFailed = 'transfer.failed',

  IdentityVerificationStoring = 'identity_verification.storing',
  IdentityVerificationPending = 'identity_verification.pending',
  IdentityVerificationReviewing = 'identity_verification.reviewing',
  IdentityVerificationWaiting = 'identity_verification.waiting',
  IdentityVerificationExpired = 'identity_verification.expired',
  IdentityVerificationCompleted = 'identity_verification.completed',
}

export class CybridWebhookRequestDto {
  guid: string;
  organization_guid: string;
  bank_guid: string;
  event_type: WebhookEventEnum;
  object_guid: string;
  environment: PostSubscriptionOrganizationModelEnvironmentEnum;
}
