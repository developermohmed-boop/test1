import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsOptional, Matches, MinLength } from 'class-validator';
import { RegularRoles } from '@base/base.enum';
import { CreateUserDto } from './create-user.dto';

export class UpdateUserDto extends PartialType(CreateUserDto) {
  @ApiPropertyOptional({ format: 'phone' })
  phone_number?: string;

  firstName?: string;

  middleName?: string;

  lastName?: string;

  region?: string;

  country?: string;

  city?: string;

  postcode?: string;

  @Type(() => Date)
  date_of_birth?: Date;

  @IsEnum(RegularRoles)
  role?: RegularRoles = RegularRoles.INDIVIDUAL;

  // passwords
  @IsOptional()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  @Matches(/(?=.*[A-Z])/, { message: 'Password must contain at least one uppercase letter' })
  @Matches(/(?=.*[a-z])/, { message: 'Password must contain at least one lowercase letter' })
  @Matches(/(?=.*\d)/, { message: 'Password must contain at least one number' })
  @Matches(/(?=.*[\W_])/, { message: 'Password must contain at least one special character' })
  password?: string;

  old_password?: string;
}
