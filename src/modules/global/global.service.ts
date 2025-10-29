import { Inject, Injectable } from '@nestjs/common';
import { BasePageQueryParamsDto } from '@base/dto/page-query-params.dto';
import { BANK_PROVIDER_SERVICE_KEY, IBankService } from '@/providers/cybrid/cybrid.interface';
import { AssetsListRequestDto, AssetsListResponseDto } from './dto/assets.dto';

@Injectable()
export class GlobalService {
  constructor(
    @Inject(BANK_PROVIDER_SERVICE_KEY)
    private readonly bankService: IBankService,
  ) {}

  async listAssets(query: AssetsListRequestDto): Promise<AssetsListResponseDto> {
    const assets = await this.bankService.organizationAdaptor.listAssets({
      page: query.page - 1,
      perPage: query.per_page,
      code: query.code,
    });

    return {
      page: query.page,
      per_page: query.per_page,
      total: assets.total,
      objects: assets.objects,
      pagesCount: query.pageCount(assets.total),
    };
  }

  async listSymbols(query: BasePageQueryParamsDto): Promise<any> {
    const symbols = await this.bankService.bankAdaptor.listSymbols();

    const startIndex = query.page - 1;
    const endIndex = startIndex + query.per_page;
    const filterAssets = symbols.slice(startIndex, endIndex);

    return {
      page: query.page,
      per_page: query.per_page,
      total: symbols.length,
      objects: filterAssets,
      pagesCount: query.pageCount(symbols.length),
    };
  }
}
