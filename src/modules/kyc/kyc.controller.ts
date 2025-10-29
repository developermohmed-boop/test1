import { UserDto } from '@module/user/dto/user.dto';
import { Controller, Get, Post } from '@nestjs/common';
import { AppType } from '@base/base.enum';
import { Auth } from '@/decorators/auth.decorator';
import { CurrentUser } from '@/decorators/current-user.decorator';
import { KycService } from './kyc.service';

@Auth(AppType.REGULAR)
@Controller('kyc')
export class KycController {
  constructor(private readonly kycService: KycService) {}

  @Post()
  createKyc(@CurrentUser() user: UserDto) {
    return this.kycService.createKyc(user);
  }

  @Get()
  findOne(@CurrentUser() user: UserDto) {
    return this.kycService.findOne(user.cybridCustomerId);
  }
}
