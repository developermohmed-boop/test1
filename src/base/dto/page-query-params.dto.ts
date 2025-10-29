import { Transform } from 'class-transformer';
import { IsEnum, IsInt, Max, Min } from 'class-validator';
import { DEFAULT_PAGE_NUMBER, DEFAULT_PAGE_SIZE } from '@base/base.constants';

export class BasePageQueryParamsDto {
  @IsInt()
  @Min(0)
  page?: number = DEFAULT_PAGE_NUMBER;

  @IsInt()
  @Min(1)
  @Max(50)
  per_page?: number = DEFAULT_PAGE_SIZE;

  get offset(): number {
    return (this.page - 1) * this.per_page;
  }

  pageCount(total: number): number {
    return Math.ceil(total / this.per_page);
  }
}
export class BaseIncludesParamsDto<TEnum extends string> {
  @IsEnum(Object as any, { each: true })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      return value.split(',').map((v) => v.trim());
    }
    return value;
  })
  includes?: TEnum[]; // 'Comma separated relations. Example: user,profile'
}
