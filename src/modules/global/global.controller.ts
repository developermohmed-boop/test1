import { Controller, Get, Query } from '@nestjs/common';
import { AssetsListRequestDto } from './dto/assets.dto';
import { GlobalService } from './global.service';

@Controller('global')
export class GlobalController {
  constructor(private readonly globalService: GlobalService) {}

  @Get('Assets')
  listAssets(@Query() query: AssetsListRequestDto) {
    return this.globalService.listAssets(query);
  }

  @Get('Symbols')
  listSymbols(@Query() query: AssetsListRequestDto) {
    return this.globalService.listSymbols(query);
  }
}
