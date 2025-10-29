import { BankEntity } from '@module/agent/entities/bank.entity';
import { WebhookModule } from '@module/webhook/webhook.module';
import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BankAdaptor } from './adaptors/cybrid.bank.adaptor';
import { OrganizationAdaptor } from './adaptors/cybrid.organization.adaptor';
import { BANK_PROVIDER_SERVICE_KEY } from './cybrid.interface';
import { CybridService } from './cybrid.service';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([BankEntity]), WebhookModule],
  providers: [
    {
      // main service
      provide: BANK_PROVIDER_SERVICE_KEY,
      useClass: CybridService,
    },

    // helper Adaptors
    OrganizationAdaptor,
    BankAdaptor,
  ],
  exports: [BANK_PROVIDER_SERVICE_KEY],
  controllers: [],
})
export class CybridModule {}
