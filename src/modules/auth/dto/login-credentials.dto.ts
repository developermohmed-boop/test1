import { ChallengeNameType } from '@aws-sdk/client-cognito-identity-provider';
import { AgentDto } from '@module/agent/dto/agent.dto';
import { UserDto } from '@module/user/dto/user.dto';
import { IsEmail, IsObject } from 'class-validator';

export class LoginCredentialsDto {
  @IsEmail()
  email: string;
  password: string;
}

export class LoginResponseDto {
  AccessToken: string;
  RefreshToken: string;
  IdToken: string;
  User: UserDto | AgentDto;

  ChallengeName?: ChallengeNameType;

  Session?: string;
}

export class RespondToAuthChallengeDto {
  ChallengeName: ChallengeNameType;

  Session: string;

  @IsObject()
  data: LoginCredentialsDto;
}
