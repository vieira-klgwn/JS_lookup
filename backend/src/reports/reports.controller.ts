// ============================================================================
// REPORTS CONTROLLER
// ============================================================================
//   GET /reports/dashboard               stats cards
//   GET /reports/between?from=&to=       JSON report between two dates
//   GET /reports/pdf?from=&to=           downloads a PDF file
//   GET /reports/ticket/:id              downloads a single ticket PDF
// ============================================================================
import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reports')
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('dashboard')
  dashboard() {
    return this.reportsService.dashboard();
  }

  @Get('between')
  between(@Query('from') from: string, @Query('to') to: string) {
    return this.reportsService.between(from, to);
  }

  @Get('pdf')
  async pdf(
    @Query('from') from: string,
    @Query('to') to: string,
    @Res() res: Response,
  ) {
    const buffer = await this.reportsService.exportPdf(from, to);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="report-${from}-to-${to}.pdf"`,
    });
    res.send(buffer);
  }

  @Get('ticket/:id')
  async ticket(@Param('id', ParseIntPipe) id: number, @Res() res: Response) {
    const buffer = await this.reportsService.ticketPdf(id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="ticket-${id}.pdf"`,
    });
    res.send(buffer);
  }
}
