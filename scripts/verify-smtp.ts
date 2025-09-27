import nodemailer from 'nodemailer';
import { env } from '../src/env';

async function main() {
  const host = env.EMAIL_SERVER_HOST;
  const port = parseInt(env.EMAIL_SERVER_PORT ?? '0', 10);
  const user = env.EMAIL_SERVER_USER;
  const pass = env.EMAIL_SERVER_PASSWORD;
  const from = env.FROM_EMAIL;

  if (!host || !port || !user || !pass || !from) {
    console.error('Missing SMTP env. Required: FROM_EMAIL, EMAIL_SERVER_HOST, EMAIL_SERVER_PORT, EMAIL_SERVER_USER, EMAIL_SERVER_PASSWORD');
    process.exit(1);
  }

  const transport = {
    host,
    port,
    secure: port === 465,
    auth: {
      user,
      pass,
    },
    tls: {
      rejectUnauthorized: env.NODE_ENV === 'production',
    },
  } as const;

  const transporter = nodemailer.createTransport(transport);

  console.log('Verifying SMTP connection to %s:%d ...', host, port);
  try {
    await transporter.verify();
    console.log('✅ SMTP verify OK');
  } catch (err) {
    console.error('❌ SMTP verify FAILED');
    console.error(err);
    process.exit(2);
  }

  const to = process.argv[2] || process.env.SMTP_TEST_TO;
  if (to) {
    console.log('Sending test email to %s ...', to);
    try {
      await transporter.sendMail({
        to,
        from,
        subject: 'SplitPro SMTP test',
        text: 'This is a test email from SplitPro SMTP verification.',
        html: '<p>This is a <b>test</b> email from SplitPro SMTP verification.</p>',
      });
      console.log('✅ Test email sent');
    } catch (err) {
      console.error('❌ Failed to send test email');
      console.error(err);
      process.exit(3);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(99);
});

