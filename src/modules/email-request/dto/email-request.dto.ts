import { IsEmail, IsIn, IsString } from 'class-validator';

import type { TypeRequest } from '../types/type-request';

export class EmailRequestDto {
  @IsEmail()
  email!: string;

  @IsString()
  name!: string;

  @IsIn(['recoverPassword', 'activeAccount'])
  type!: TypeRequest;
}
