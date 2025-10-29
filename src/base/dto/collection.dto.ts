import { Type } from '@nestjs/common';
import { ApiExtraModels, ApiProperty, getSchemaPath } from '@nestjs/swagger';

export function BaseCollectionDto<TModel extends Type<any>>(model: TModel) {
  @ApiExtraModels(model)
  class BaseCollectionDtoClass {
    page: number;
    per_page: number;
    total: number;
    pagesCount: number;

    @ApiProperty({ type: 'array', items: { $ref: getSchemaPath(model) } })
    objects: InstanceType<TModel>[];
  }

  return BaseCollectionDtoClass;
}
