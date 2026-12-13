import { Module, Global } from '@nestjs/common';
import { EmailService } from './services/email.service.js';
import { QRCodeService } from './services/qrcode.service.js';

@Global()
@Module({
  providers: [EmailService, QRCodeService],
  exports: [EmailService, QRCodeService],
})
export class CommonModule {}
