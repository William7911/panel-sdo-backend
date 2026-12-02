import { Controller, Get } from '@nestjs/common';
import { sdo } from './common/sdo.js';
import { Public } from './auth/decorators.js';
import { AppService } from './app.service.js';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Public()
  @Get()
  getHealth() {
    return sdo({
      status: 'ok',
      service: this.appService.getServiceName(),
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    });
  }
}
