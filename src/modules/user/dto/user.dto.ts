import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsEmail, IsEnum } from 'class-validator';
import { RegularRoles } from '@base/base.enum';
import { BaseCollectionDto } from '@base/dto/collection.dto';
import { CountryCode, IsPhoneNumberMultiple } from '@/decorators/is-phone-number-multiple';
import { UserBusinessEntity } from '../entities/business.entity';
import { UserEntity } from '../entities/user.entity';

export class UserDto extends PartialType(UserEntity) {
  id: string;

  @ApiProperty({ nullable: false, format: 'email' })
  @IsEmail()
  email: string = null;

  @IsPhoneNumberMultiple([CountryCode.CA, CountryCode.US], { message: 'Invalid US phone number' })
  phone_number: string = null;

  @IsEnum(RegularRoles)
  role: RegularRoles;

  businessInfo?: UserBusinessEntity | null = null;
}
export class UserListDto extends BaseCollectionDto(UserDto) {}
