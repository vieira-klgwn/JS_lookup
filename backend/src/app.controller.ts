import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  // Simple health-check endpoint at GET /
  @Get()
  getHello(): string {
    return this.appService.getHello();
  }
}
