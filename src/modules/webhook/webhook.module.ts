import { AuthModule } from '@module/auth/auth.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WebhookEntity } from './entities/webhooks';
import { WebhookController } from './webhook.controller';
import { WebhookService } from './webhook.service';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([WebhookEntity])],
  controllers: [WebhookController],

  providers: [WebhookService],
  exports: [WebhookService],
})
export class WebhookModule {}
