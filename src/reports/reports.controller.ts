import { Body, Controller, Get, Header, Param, Post } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { CreateReportDto } from './dto/create-report.dto';

@Controller()
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('healthz')
  health() {
    return { ok: true };
  }

  /** Called by the widget from any origin, so it must stay CORS-open. */
  @Post('api/reports')
  @Header('Access-Control-Allow-Origin', '*')
  create(@Body() dto: CreateReportDto) {
    return this.reports.ingest(dto);
  }

  @Get('api/reports')
  list() {
    return this.reports.findForDashboard();
  }

  @Get('api/reports/:id')
  findOne(@Param('id') id: string) {
    return this.reports.findOne(id);
  }
}
