import { Controller, Get } from '@nestjs/common';

import { ApiExcludeController } from '@nestjs/swagger';

import { Public } from '../decorators';

@ApiExcludeController()
@Controller('health')
export class HealthController {
  @Get()
  @Public()
  check() {
    return { status: 'ok' };
  }
}
