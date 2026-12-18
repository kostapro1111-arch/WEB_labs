import { Module } from '@nestjs/common';
import { HomeworkModule } from './homework/homework.module';
import { MailModule } from './mail/mail.module';
import { NotificationsModule } from './notifications/notifications.module';
import { StreamModule } from './stream/stream.module';

@Module({
  imports: [NotificationsModule, StreamModule, MailModule, HomeworkModule],
})
export class AppModule {}
