import React, { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { api } from '~/utils/api';

type PixKeyType = 'CPF' | 'EMAIL' | 'PHONE' | 'RANDOM';

export const OnboardingChat: React.FC = () => {
  const router = useRouter();
  const addPixKey = api.pix.addPixKey.useMutation();
  const updateWA = api.user.updateWhatsAppSettings.useMutation();
  const testWA = api.user.testWhatsAppConnection.useMutation();
  const completeOnboarding = api.user.completeOnboarding.useMutation();
  const utils = api.useUtils();

  const [step, setStep] = useState<'intro' | 'pix_type' | 'pix_value' | 'wa_optin' | 'explain_friends' | 'done'>('intro');
  const [pixType, setPixType] = useState<PixKeyType>('RANDOM');
  const [pixValue, setPixValue] = useState('');
  const [waNumber, setWaNumber] = useState('');
  const [explanation, setExplanation] = useState('');
  const [loading, setLoading] = useState(false);

  const canContinuePix = useMemo(() => pixValue.trim().length > 0 || pixType === 'RANDOM', [pixType, pixValue]);

  const onPickPixType = (t: PixKeyType) => {
    setPixType(t);
    if (t === 'RANDOM') {
      setPixValue('');
    }
    setStep('pix_value');
  };

  const onSavePix = async () => {
    if (!canContinuePix) {return;}
    setLoading(true);
    try {
      await addPixKey.mutateAsync({ pixKey: pixValue || 'RANDOM', pixKeyType: pixType });
      setStep('wa_optin');
    } catch (e) {
      // noop
    } finally {
      setLoading(false);
    }
  };

  const onSaveWA = async () => {
    setLoading(true);
    try {
      if (waNumber.trim()) {
        await updateWA.mutateAsync({ phoneNumber: `+${waNumber.replace(/\D/g, '')}`, optIn: true });
        await testWA.mutateAsync();
      }
      setStep('explain_friends');
    } catch (e) {
      setStep('explain_friends');
    } finally {
      setLoading(false);
    }
  };

  const onSkipToCompletion = useCallback(async () => {
    setLoading(true);
    try {
      await completeOnboarding.mutateAsync({
        answers: {
          pixKeyType: pixType,
          pixKey: pixValue || (pixType === 'RANDOM' ? 'RANDOM' : undefined),
          whatsappOptIn: !!waNumber.trim(),
          whatsappPhone: waNumber.trim() ? `+${waNumber.replace(/\D/g, '')}` : undefined,
          explanationMessage: explanation.trim() || undefined,
        },
      });
      // 🎯 CRITICAL FIX: Invalidate the onboarding cache to prevent redirect loop
      await utils.user.needsOnboarding.invalidate();
      setStep('done');
    } catch (e) {
      setStep('done');
    } finally {
      setLoading(false);
    }
  }, [completeOnboarding, pixType, pixValue, waNumber, explanation, utils]);

  const onFinish = useCallback(async () => {
    setLoading(true);
    try {
      await completeOnboarding.mutateAsync({
        answers: {
          pixKeyType: pixType,
          pixKey: pixValue || (pixType === 'RANDOM' ? 'RANDOM' : undefined),
          whatsappOptIn: !!waNumber.trim(),
          whatsappPhone: waNumber.trim() ? `+${waNumber.replace(/\D/g, '')}` : undefined,
          explanationMessage: explanation.trim() || undefined,
        },
      });
      // 🎯 CRITICAL FIX: Invalidate the onboarding cache to prevent redirect loop
      await utils.user.needsOnboarding.invalidate();
      setStep('done');
      void router.push('/balances');
    } catch (e) {
      setStep('done');
    } finally {
      setLoading(false);
    }
  }, [completeOnboarding, pixType, pixValue, waNumber, explanation, router, utils]);

  return (
    <div className="mx-auto max-w-md p-4 space-y-4">
      {step === 'intro' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-muted p-4">👋 Vamos configurar seus recebimentos no PIXME.</div>
          <div className="rounded-2xl bg-muted p-4">💳 Primeiro, qual sua <b>chave Pix</b> para receber?</div>
          <div className="flex gap-2 flex-wrap">
            <Button onClick={() => onPickPixType('CPF')} variant="outline">CPF</Button>
            <Button onClick={() => onPickPixType('PHONE')} variant="outline">Telefone</Button>
            <Button onClick={() => onPickPixType('EMAIL')} variant="outline">Email</Button>
            <Button onClick={() => onPickPixType('RANDOM')} variant="outline">Chave aleatória</Button>
          </div>
        </div>
      )}

      {step === 'pix_value' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-muted p-4">Digite sua chave {pixType}:</div>
          {pixType !== 'RANDOM' ? (
            <Input placeholder="sua-chave-pix" value={pixValue} onChange={(e) => setPixValue(e.target.value)} />
          ) : (
            <div className="text-sm text-gray-400">Usaremos sua chave aleatória</div>
          )}
          <div className="flex gap-2">
            <Button onClick={onSavePix} disabled={loading || !canContinuePix}>Continuar</Button>
            <Button variant="outline" onClick={() => setStep('intro')}>Voltar</Button>
          </div>
        </div>
      )}

      {step === 'wa_optin' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-muted p-4">📲 Quer receber mensagens pelo WhatsApp?</div>
          <Input placeholder="Ex.: 5511999999999" value={waNumber} onChange={(e) => setWaNumber(e.target.value)} />
          <div className="flex gap-2">
            <Button onClick={onSaveWA} disabled={loading}>Concluir</Button>
            <Button variant="outline" onClick={onSkipToCompletion} disabled={loading}>Pular</Button>
          </div>
        </div>
      )}

      {step === 'explain_friends' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-muted p-4">📝 Antes de convidar seus amigos, explique rapidamente como funciona para eles.</div>
          <Input placeholder="Ex.: Vamos usar o PIXME para dividir despesas. Você paga via Pix direto pra mim e o app calcula o resto." value={explanation} onChange={(e) => setExplanation(e.target.value)} />
          <div className="flex gap-2">
            <Button onClick={onFinish} disabled={loading}>Salvar e finalizar</Button>
            <Button variant="outline" onClick={onSkipToCompletion} disabled={loading}>Pular</Button>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-muted p-4">✅ Pronto! Você já pode cobrar seus amigos com Pix direto para sua conta.</div>
          <div className="flex gap-2">
            <Button className="w-full" onClick={() => router.push('/add')}>Adicionar despesa</Button>
            <Button variant="outline" className="w-full" onClick={() => router.push('/groups')}>Ver grupos</Button>
          </div>
        </div>
      )}
    </div>
  );
};

