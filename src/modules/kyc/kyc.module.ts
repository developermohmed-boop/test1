import { AuthModule } from '@module/auth/auth.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { KycEntity } from './entities/kyc.entity';
import { KycController } from './kyc.controller';
import { KycService } from './kyc.service';

@Module({
  controllers: [KycController],
  providers: [KycService],
  imports: [AuthModule, TypeOrmModule.forFeature([KycEntity])],
})
export class KycModule {}
