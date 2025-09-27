import { type NextPage } from 'next';
import Head from 'next/head';
import { OnboardingChat } from '~/components/Onboarding/OnboardingChat';

const OnboardingPage: NextPage & { auth?: boolean } = () => {
  return (
    <>
      <Head>
        <title>Onboarding - PIXME</title>
      </Head>
      <main className="mx-auto max-w-lg px-4 py-6">
        <h1 className="mb-4 text-2xl font-semibold">Configurar recebimentos</h1>
        <OnboardingChat />
      </main>
    </>
  );
};

OnboardingPage.auth = true;

export default OnboardingPage;

