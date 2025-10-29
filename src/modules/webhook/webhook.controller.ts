import { Controller, Delete, Get, Headers, Param, Post, Query, Req, Res } from '@nestjs/common';
import { Request, Response } from 'express';
import { ListWebhooksRequestDto } from './dto/webhooks.request.dto';
import { WebhookService } from './webhook.service';

@Controller('webhook')
export class WebhookController {
  constructor(private readonly webhookService: WebhookService) {}

  @Get()
  list(@Query() query: ListWebhooksRequestDto) {
    return this.webhookService.list(query);
  }

  /** delete webhook by id */
  @Delete(':webhook_id')
  delete(@Param('webhook_id') guid: string) {
    return this.webhookService.delete(guid);
  }

  /** this endpoint for Cybrid not for you */
  @Post('cybrid')
  handleWebhook(
    @Req() req: Request,
    @Res() res: Response,
    @Headers('x-cybrid-signature') signature: string,
  ) {
    // ✅ immediately respond with 2xx
    res.status(200).send('ok');

    // 👇 process the event asynchronously after responding
    setImmediate(() => this.webhookService.handleWebhook(req, signature));
  }
}
