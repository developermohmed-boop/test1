import { AuthModule } from '@module/auth/auth.module';
import { KycEntity } from '@module/kyc/entities/kyc.entity';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountsController } from './accounts.controller';
import { AccountsService } from './accounts.service';
import { AccountEntity } from './entities/account.entity';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([KycEntity, AccountEntity])],
  controllers: [AccountsController],
  providers: [AccountsService],
})
export class AccountsModule {}
