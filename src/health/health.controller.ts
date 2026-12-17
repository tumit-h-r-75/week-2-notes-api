import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { HealthCheck, HealthCheckService, MemoryHealthIndicator } from '@nestjs/terminus';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly memory: MemoryHealthIndicator,
  ) {}

  /**
   * 200 when every check passes, 503 when one fails. A load balancer or uptime
   * monitor calls this. There is no database yet, so it checks memory only.
   */
  @Get()
  @HealthCheck()
  check() {
    return this.health.check([
      () => this.memory.checkHeap('memory_heap', '300mb'),
      () => this.memory.checkRSS('memory_rss', '500mb'),
    ]);
  }
}
