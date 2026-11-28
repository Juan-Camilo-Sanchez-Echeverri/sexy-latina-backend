import { IsEmail, IsIn, IsString } from 'class-validator';

import type { TypeRequest } from '../types/type-request';

export class ValidateEmailRequest {
  @IsEmail()
  email!: string;

  @IsIn(['recoverPassword', 'activeAccount'])
  type!: TypeRequest;

  @IsString()
  token!: string;
}
