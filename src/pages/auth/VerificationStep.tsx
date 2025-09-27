// oxlint-disable no-html-link-for-pages
import { type FC, useCallback, useMemo } from 'react';
import { useTranslation } from 'next-i18next';
import { Button } from '~/components/ui/button';
import { signIn } from 'next-auth/react';

interface VerificationStepProps {
  feedbackEmail?: string;
  email: string;
  callbackUrl?: string;
}

const VerificationStep: FC<VerificationStepProps> = ({ feedbackEmail, email, callbackUrl }) => {
  const { t } = useTranslation();

  const resend = useCallback(async () => {
    if (!email) {return;}
    await signIn('email', { email: email.toLowerCase(), callbackUrl, redirect: false });
  }, [email, callbackUrl]);

  const feedbackEmailLink = useMemo(() => `mailto:${feedbackEmail}`, [feedbackEmail]);

  return (
    <>
      <main className="flex h-full flex-col justify-center lg:justify-normal">
        <div className="flex flex-col items-center lg:mt-20">
          <div className="mb-10 flex items-center gap-4">
            <p className="text-primary text-3xl">PIXME</p>
          </div>
          <p className="mt-6 w-[300px] text-center text-sm">
            {t('auth.otp_sent')}
          </p>
          <Button onClick={resend} className="mt-6 w-[300px] bg-white hover:bg-gray-100 focus:bg-gray-100">
            {t('auth.send_magic_link')}
          </Button>

          {feedbackEmail && (
            <p className="text-muted-foreground mt-6 w-[300px] text-center text-sm">
              {t('auth.trouble_logging_in')}
              <br />
              {/* oxlint-disable-next-line next/no-html-link-for-pages */}
              <a className="underline" href={feedbackEmailLink}>
                {feedbackEmail ?? ''}
              </a>
            </p>
          )}
        </div>
      </main>
    </>
  );
};

export default VerificationStep;
