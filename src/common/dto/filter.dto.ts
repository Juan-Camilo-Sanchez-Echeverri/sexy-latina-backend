import { UnprocessableEntityException } from '@nestjs/common';

import { ApiHideProperty } from '@nestjs/swagger';

import type { QueryFilter } from 'mongoose';

import { IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';

import { PaginationDto } from './pagination.dto';

const FORBIDDEN_QUERY_OPERATORS = [
  '$where',
  '$regex',
  '$expr',
  '$accumulator',
  '$function',
];

function containsUnsafeOperators(value: unknown): boolean {
  if (value === null || typeof value !== 'object') return false;

  for (const key of Object.keys(value)) {
    if (FORBIDDEN_QUERY_OPERATORS.includes(key)) return true;

    if (containsUnsafeOperators((value as Record<string, unknown>)[key])) {
      return true;
    }
  }
  return false;
}

// ? el generico es el documento que se va a filtrar
export class FilterDto<T> extends PaginationDto {
  @IsOptional()
  @ApiHideProperty()
  @Transform(({ value }: { value: QueryFilter<T> }) => {
    if (containsUnsafeOperators(value)) {
      throw new UnprocessableEntityException(
        'The filter contains disallowed query operators.',
      );
    }
    for (const key in value) {
      if (value[key] === 'undefined' || value[key] === '') {
        throw new UnprocessableEntityException(
          `The value for filter parameter '${key}' is not valid.`,
        );
      }
    }
    return value;
  })
  data: QueryFilter<T> = {};
}
