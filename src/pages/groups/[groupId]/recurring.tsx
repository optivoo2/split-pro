import { useRouter } from 'next/router';
import React, { useCallback, useState } from 'react';
import { useTranslation } from 'next-i18next';
import MainLayout from '~/components/Layout/MainLayout';
import { api } from '~/utils/api';
import { Input } from '~/components/ui/input';
import { Button } from '~/components/ui/button';
import { type NextPageWithUser } from '~/types';

const RecurringPage: NextPageWithUser = () => {
  const { t } = useTranslation();
  const router = useRouter();
  const groupId = parseInt(router.query.groupId as string);

  const list = api.recurring.listByGroup.useQuery({ groupId }, { enabled: !!groupId });
  const create = api.recurring.create.useMutation();
  const toggle = api.recurring.toggleActive.useMutation();
  const remove = api.recurring.remove.useMutation();
  const update = api.recurring.update.useMutation();
  const group = api.group.getGroupDetails.useQuery({ groupId }, { enabled: !!groupId });

  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [frequency, setFrequency] = useState<'WEEKLY' | 'MONTHLY'>('MONTHLY');
  const [dayOfMonth, setDayOfMonth] = useState<number | undefined>(undefined);
  const [dayOfWeek, setDayOfWeek] = useState<number | undefined>(1);
  const [paidBy, setPaidBy] = useState<number | undefined>(undefined);
  const [selected, setSelected] = useState<Record<number, boolean>>({});
  const [splitType, setSplitType] = useState<'EQUAL' | 'EXACT' | 'PERCENTAGE'>('EQUAL');
  const [exactValues, setExactValues] = useState<Record<number, string>>({});
  const [percentValues, setPercentValues] = useState<Record<number, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);

  const onSubmit = useCallback(async () => {
    if (!groupId || !name.trim() || !amount.trim()) return;
    const participantsUserIds = Object.entries(selected)
      .filter(([, v]) => v)
      .map(([k]) => parseInt(k));
    let participantsOverride: { userId: number; amount: string }[] | undefined;
    if (splitType === 'EXACT') {
      participantsOverride = participantsUserIds.map((uid) => ({ userId: uid, amount: (exactValues[uid] ?? '0') }));
    } else if (splitType === 'PERCENTAGE') {
      const total = parseFloat(amount.replace(',', '.')) || 0;
      participantsOverride = participantsUserIds.map((uid) => {
        const pct = parseFloat(percentValues[uid] ?? '0') || 0;
        const value = (total * pct) / 100;
        return { userId: uid, amount: value.toFixed(2).replace('.', ',') };
      });
    }
    if (editingId) {
      await update.mutateAsync({ id: editingId, name, amount, frequency, dayOfMonth, dayOfWeek, paidBy, participantsUserIds, splitType, participantsOverride, currency: 'BRL' });
    } else {
      await create.mutateAsync({ groupId, name, amount, frequency, dayOfMonth, dayOfWeek, paidBy, participantsUserIds, splitType, participantsOverride });
    }
    setName('');
    setAmount('');
    setSelected({});
    setExactValues({});
    setPercentValues({});
    setEditingId(null);
    await list.refetch();
  }, [groupId, name, amount, frequency, dayOfMonth, dayOfWeek, paidBy, selected, splitType, exactValues, percentValues, editingId, create, update, list]);

  const onEdit = useCallback((r: any) => {
    setEditingId(r.id);
    setName(r.name);
    setAmount((Number(r.amount) / 100).toFixed(2));
    setFrequency(r.frequency);
    setDayOfMonth(r.dayOfMonth ?? undefined);
    setDayOfWeek(r.dayOfWeek ?? undefined);
    setPaidBy(r.paidBy ?? undefined);
    setSplitType(r.splitType);
    const selectedMap: Record<number, boolean> = {};
    const exVals: Record<number, string> = {};
    const pctVals: Record<number, string> = {};
    try {
      const total = Number(r.amount) / 100;
      const parts = (r as any).participants as Array<{ userId: number; amount: any }>;
      for (const p of parts) {
        selectedMap[p.userId] = true;
        if (r.splitType === 'EXACT') {
          exVals[p.userId] = (Number(p.amount) / 100).toFixed(2);
        } else if (r.splitType === 'PERCENTAGE') {
          const v = Number(p.amount) / 100;
          const pct = total > 0 ? (v / total) * 100 : 0;
          pctVals[p.userId] = pct.toFixed(2);
        }
      }
    } catch {}
    setSelected(selectedMap);
    setExactValues(exVals);
    setPercentValues(pctVals);
  }, []);

  const cancelEdit = useCallback(() => {
    setEditingId(null);
    setName('');
    setAmount('');
    setSelected({});
    setExactValues({});
    setPercentValues({});
  }, []);

  return (
    <MainLayout title={<span>Recorrentes</span>}>
      <div className="mt-4 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Input placeholder="Nome" value={name} onChange={(e) => setName(e.target.value)} />
          <Input placeholder="Valor (ex.: 200,00)" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <Button variant={frequency === 'MONTHLY' ? 'default' : 'outline'} onClick={() => setFrequency('MONTHLY')}>Mensal</Button>
          <Button variant={frequency === 'WEEKLY' ? 'default' : 'outline'} onClick={() => setFrequency('WEEKLY')}>Semanal</Button>
        </div>
        {frequency === 'MONTHLY' ? (
          <div className="flex items-center gap-2">
            <Input type="number" placeholder="Dia do mês (1-28)" value={dayOfMonth ?? ''} onChange={(e) => setDayOfMonth(parseInt(e.target.value) || undefined)} />
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Input type="number" placeholder="Dia da semana (0=Dom 6=Sáb)" value={dayOfWeek ?? ''} onChange={(e) => setDayOfWeek(parseInt(e.target.value) || undefined)} />
          </div>
        )}

        <div className="mt-2">
          <div className="mb-1 text-sm text-gray-500">Tipo de divisão</div>
          <div className="flex gap-2">
            <Button size="sm" variant={splitType === 'EQUAL' ? 'default' : 'outline'} onClick={() => setSplitType('EQUAL')}>Igual</Button>
            <Button size="sm" variant={splitType === 'EXACT' ? 'default' : 'outline'} onClick={() => setSplitType('EXACT')}>Exato</Button>
            <Button size="sm" variant={splitType === 'PERCENTAGE' ? 'default' : 'outline'} onClick={() => setSplitType('PERCENTAGE')}>%</Button>
          </div>
        </div>

        <div className="mt-2">
          <div className="mb-1 text-sm text-gray-500">Participantes</div>
          <div className="flex flex-col gap-1">
            {group.data?.groupUsers.map((gu) => (
              <label key={gu.userId} className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!selected[gu.userId]} onChange={() => setSelected((s) => ({ ...s, [gu.userId]: !s[gu.userId] }))} />
                <span className="w-48 truncate">{gu.user.name ?? gu.user.email}</span>
                {splitType === 'EXACT' && selected[gu.userId] && (
                  <Input
                    placeholder="Valor (ex.: 50,00)"
                    value={exactValues[gu.userId] ?? ''}
                    onChange={(e) => setExactValues((v) => ({ ...v, [gu.userId]: e.target.value }))}
                  />
                )}
                {splitType === 'PERCENTAGE' && selected[gu.userId] && (
                  <Input
                    placeholder="%"
                    value={percentValues[gu.userId] ?? ''}
                    onChange={(e) => setPercentValues((v) => ({ ...v, [gu.userId]: e.target.value }))}
                  />
                )}
              </label>
            ))}
          </div>
        </div>

        <div className="mt-2">
          <div className="mb-1 text-sm text-gray-500">Pago por</div>
          <div className="flex flex-wrap gap-2">
            {group.data?.groupUsers.map((gu) => (
              <Button key={gu.userId} size="sm" variant={paidBy === gu.userId ? 'default' : 'outline'} onClick={() => setPaidBy(gu.userId)}>
                {gu.user.name ?? gu.user.email}
              </Button>
            ))}
          </div>
        </div>
        <div className="mt-2">
          {splitType === 'EXACT' && (
            <div className="text-xs text-gray-500">
              Os valores devem somar o total informado.
            </div>
          )}
          {splitType === 'PERCENTAGE' && (
            <div className="text-xs text-gray-500">As porcentagens devem somar 100%.</div>
          )}
          <Button onClick={onSubmit} disabled={(create.isPending || update.isPending) || !name || !amount}>
            {editingId ? 'Salvar alterações' : 'Criar recorrência'}
          </Button>
          {editingId && (
            <Button variant="outline" className="ml-2" onClick={cancelEdit}>Cancelar</Button>
          )}
        </div>

        <div className="mt-6">
          <h3 className="mb-2 text-lg font-semibold">Agendadas</h3>
          <div className="flex flex-col gap-2">
            {list.data?.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded border p-3">
                <div>
                  <div className="font-medium">{r.name}</div>
                  <div className="text-xs text-gray-500">{r.frequency} • Próxima: {new Date(r.nextRun).toLocaleDateString()}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => onEdit(r)}>Editar</Button>
                  <Button size="sm" variant={r.isActive ? 'secondary' : 'default'} onClick={async () => { await toggle.mutateAsync({ id: r.id, isActive: !r.isActive }); await list.refetch(); }}>
                    {r.isActive ? 'Pausar' : 'Ativar'}
                  </Button>
                  <Button size="sm" variant="destructive" onClick={async () => { await remove.mutateAsync({ id: r.id }); await list.refetch(); }}>Remover</Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </MainLayout>
  );
};

RecurringPage.auth = true;
export default RecurringPage;
