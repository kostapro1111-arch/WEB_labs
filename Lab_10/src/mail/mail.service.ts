import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;

  constructor() {
    // Mailpit (Docker): SMTP localhost:1025
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'localhost',
      port: Number(process.env.SMTP_PORT || 1025),
      ignoreTLS: true,
    });
  }

  async sendNotificationEmail(
    to: string,
    subject: string,
    htmlContent: string,
  ): Promise<void> {
    const info = await this.transporter.sendMail({
      from: '"Online Courses Platform" <no-reply@courses.local>',
      to,
      subject,
      html: htmlContent,
    });
    this.logger.log(
      `Лист успішно надіслано на адресу ${to} (Message ID: ${info.messageId})`,
    );
  }

  /**
   * HTML-шаблон: оцінка практичного завдання (варіант 9).
   */
  buildGradeEmailHtml(params: {
    studentName: string;
    assignmentTitle: string;
    grade: number;
    maxGrade: number;
    comment: string;
    mentorName: string;
  }): string {
    const { studentName, assignmentTitle, grade, maxGrade, comment, mentorName } =
      params;
    return `
<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Оцінка завдання</title>
</head>
<body style="margin:0;padding:0;background:#f4f6f8;font-family:Segoe UI,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6f8;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:28px 32px;color:#fff;">
              <div style="font-size:13px;opacity:.85;letter-spacing:1px;text-transform:uppercase;">Online Courses</div>
              <div style="font-size:22px;font-weight:700;margin-top:6px;">Оцінка практичного завдання</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 16px;font-size:16px;color:#1e293b;">Вітаємо, <strong>${studentName}</strong>!</p>
              <p style="margin:0 0 24px;font-size:15px;color:#475569;line-height:1.5;">
                Ментор <strong>${mentorName}</strong> оцінив ваше завдання
                «<em>${assignmentTitle}</em>».
              </p>
              <table width="100%" cellpadding="0" cellspacing="0" style="background:#f8fafc;border-radius:8px;margin-bottom:24px;">
                <tr>
                  <td style="padding:20px 24px;text-align:center;">
                    <div style="font-size:13px;color:#64748b;text-transform:uppercase;letter-spacing:.5px;">Ваша оцінка</div>
                    <div style="font-size:40px;font-weight:800;color:#4f46e5;margin-top:4px;">
                      ${grade}<span style="font-size:20px;color:#94a3b8;"> / ${maxGrade}</span>
                    </div>
                  </td>
                </tr>
              </table>
              <div style="font-size:13px;color:#64748b;margin-bottom:6px;">Коментар ментора</div>
              <div style="background:#eef2ff;border-left:4px solid #4f46e5;padding:14px 16px;border-radius:0 8px 8px 0;font-size:14px;color:#334155;line-height:1.55;">
                ${comment}
              </div>
              <div style="margin-top:28px;text-align:center;">
                <a href="http://localhost:3000/client.html"
                   style="display:inline-block;background:#4f46e5;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600;font-size:14px;">
                  Відкрити кабінет
                </a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 32px;background:#f8fafc;font-size:12px;color:#94a3b8;text-align:center;">
              Це автоматичне повідомлення платформи онлайн-курсів. Не відповідайте на цей лист.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }
}
