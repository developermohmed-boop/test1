import { UserDto } from '@module/user/dto/user.dto';

export class KycDto {
  customerGuid: string;
  state: string;
  personaId: string;
  user?: UserDto;
}
