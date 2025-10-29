import { EmailDto } from '@module/user/dto/create-confirm-user-dto';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { AgentRole, AppType } from '@base/base.enum';
import { BasePageQueryParamsDto } from '@base/dto/page-query-params.dto';
import { Auth } from '@/decorators/auth.decorator';
import { CurrentUser } from '@/decorators/current-user.decorator';
import { AgentService } from './agent.service';
import { CreateBankRequestDto, UpdateBankDto, UpdateOrganizationDto } from './dto/bank.dto';
import { CreateAgentDto } from './dto/create-agent.dto';

@Auth(AppType.AGENT)
@Controller('agent')
export class AgentController {
  constructor(private readonly agentService: AgentService) {}

  @ApiOperation({
    description: 'Confirm normal user no need code',
    summary: 'CONFIRM NORMAL USER',
  })
  @Post('confirm-user')
  @HttpCode(HttpStatus.ACCEPTED)
  async active_user(@Body() body: EmailDto) {
    return await this.agentService.adminConfirmUser(body.email);
  }

  @ApiOperation({
    summary: 'FORCE LOGOUT FOR NORMAL USER',
  })
  @Delete('logoutForUser')
  logoutForUser(@Body() body: EmailDto) {
    this.agentService.logoutForUser(body.email);
  }

  /** list users */
  @Get('users')
  async getAllUsers(@Query() query: BasePageQueryParamsDto) {
    return await this.agentService.get_all_users(query);
  }

  /** Create an Agent */
  @Post('create')
  async createAgent(@Body() body: CreateAgentDto) {
    return await this.agentService.createAgent(body);
  }

  /** list agents */
  @Get('agents')
  async getAllAgents(@Query() query: BasePageQueryParamsDto) {
    return await this.agentService.getAllAgents(query);
  }

  /** Get Organization information */
  @Get('Organization')
  getOrganization() {
    return this.agentService.getOrganization();
  }

  /** Update Organization information */
  @Patch('Organization')
  updateOrganization(@CurrentUser(AgentRole.ADMIN) user, @Body() newData: UpdateOrganizationDto) {
    return this.agentService.updateOrganization(newData);
  }

  // /** list banks in Organization */
  // @Get('Banks')
  // listBanks() {
  //   return this.agentService.listBanks();
  // }

  /** Get bank information */
  @Get('Banks')
  getBank(@CurrentUser() user) {
    return this.agentService.getBank(user.bank.guid);
  }

  /** Create a new bank */
  @Post('Banks')
  createBank(@Body() body: CreateBankRequestDto) {
    return this.agentService.createBank(body);
  }

  /** update bank */
  @Patch('Banks')
  updateBank(@Body() body: UpdateBankDto) {
    return this.agentService.updateBank(body);
  }

  /** for testing not more */
  @Get('test')
  test() {
    return this.agentService.test();
  }
}
