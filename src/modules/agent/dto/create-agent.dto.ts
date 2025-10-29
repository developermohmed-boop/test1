import { IsEmail } from 'class-validator';
import { AgentRole } from '@base/base.enum';
import { BankEntity } from '../entities/bank.entity';

export class CreateAgentDto {
  name?: string = '';

  @IsEmail()
  email: string;

  bank?: BankEntity;

  role: AgentRole[];

  enabled?: boolean = true;
}
