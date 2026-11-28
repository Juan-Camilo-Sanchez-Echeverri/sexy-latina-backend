import { applyDecorators } from '@nestjs/common';

import { IsStrongPassword, IsStrongPasswordOptions } from 'class-validator';

export const PASSWORD_VALIDATION_MESSAGE =
  'The password must be at least 8 characters long, contain at least one uppercase letter, one lowercase letter, one number, and one symbol.';

const options: IsStrongPasswordOptions = {
  minLength: 8,
  minLowercase: 1,
  minUppercase: 1,
  minNumbers: 1,
  minSymbols: 1,
};

export function IsPassword() {
  return applyDecorators(
    IsStrongPassword(options, {
      message: PASSWORD_VALIDATION_MESSAGE,
    }),
  );
}
