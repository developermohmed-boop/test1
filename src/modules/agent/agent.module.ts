import { AccountEntity } from '@module/accounts/entities/account.entity';
import { AuthModule } from '@module/auth/auth.module';
import { UserEntity } from '@module/user/entities/user.entity';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgentController } from './agent.controller';
import { AgentService } from './agent.service';
import { AgentEntity } from './entities/agent.entity';
import { BankEntity } from './entities/bank.entity';

@Module({
  imports: [
    AuthModule,
    TypeOrmModule.forFeature([AgentEntity, UserEntity, AccountEntity, BankEntity]),
  ],
  controllers: [AgentController],
  providers: [AgentService],
  exports: [AgentService],
})
export class AgentModule {}
