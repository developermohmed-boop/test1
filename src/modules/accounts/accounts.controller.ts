import { UserEntity } from '@module/user/entities/user.entity';
import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { AppType } from '@base/base.enum';
import { Auth } from '@/decorators/auth.decorator';
import { CurrentUser } from '@/decorators/current-user.decorator';
import { AccountsService } from './accounts.service';
import { CreateAccountDto } from './dto/create-account.dto';

@Auth(AppType.REGULAR, AppType.AGENT)
@Controller('accounts')
export class AccountsController {
  constructor(private readonly accountsService: AccountsService) {}

  /** create account for current user */
  @Post('/create')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new account for the current.',
    description: 'Creates a new Cybrid fiat account for the user',
  })
  async createAccount(@CurrentUser() user: UserEntity, @Body() data: CreateAccountDto) {
    return this.accountsService.createCustomerAccount(user, data);
  }
}
