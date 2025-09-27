import React, { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'next-i18next';
import { Copy, MessageCircle } from 'lucide-react';

import { AccountButton } from './AccountButton';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { api } from '~/utils/api';

export const ShareOnboardingMessage: React.FC = () => {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [phone, setPhone] = useState('');
  const messageQuery = api.user.getOnboardingMessage.useQuery();

  const msg = useMemo(() => messageQuery.data ?? '', [messageQuery.data]);

  const onCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(msg);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (e) {
      // noop
    }
  }, [msg]);

  const waUrl = useMemo(() => {
    const clean = phone.replace(/\D/g, '');
    if (!clean) {return undefined;}
    const encoded = encodeURIComponent(msg);
    return `https://wa.me/${clean}?text=${encoded}`;
  }, [phone, msg]);

  return (
    <div className="flex flex-col gap-2">
      <div className="rounded-lg border border-border p-3">
        <p className="whitespace-pre-wrap text-sm text-muted-foreground">{msg}</p>
        <div className="mt-2 flex gap-2">
          <Button variant="secondary" size="sm" onClick={onCopy}>
            <Copy className="mr-2 size-4" /> {copied ? 'Copiado!' : 'Copiar mensagem'}
          </Button>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Input
          placeholder="Enviar no WhatsApp (55DDDNUMERO)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        {waUrl ? (
          <a href={waUrl} target="_blank" rel="noreferrer">
            <Button size="sm" variant="default">
              <MessageCircle className="mr-1 size-4" /> Abrir WhatsApp
            </Button>
          </a>
        ) : (
          <Button size="sm" variant="outline" disabled>
            <MessageCircle className="mr-1 size-4" /> Abrir WhatsApp
          </Button>
        )}
      </div>

      <AccountButton onClick={onCopy}>
        <Copy className="size-5" /> <span className="font-medium">Copiar mensagem para compartilhar</span>
      </AccountButton>
    </div>
  );
};


