import { Controller, Get } from '@nestjs/common';
import { sdo } from '../common/sdo.js';
import { DashboardService } from './dashboard.service.js';

@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  summary() {
    return sdo(this.dashboard.summary());
  }
}
