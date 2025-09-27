import { memo, useCallback, useMemo } from 'react';

import { type CurrencyCode, parseCurrencyCode } from '~/lib/currency';

import { useTranslationWithUtils } from '~/hooks/useTranslationWithUtils';
import { GeneralPicker } from '../GeneralPicker';
import { Button } from '../ui/button';

const BRL_ONLY = [{ code: 'BRL' as CurrencyCode }];

function CurrencyPickerInner({
  className,
  currentCurrency = 'BRL',
  onCurrencyPick,
  showOnlyFrankfurter = false,
}: {
  className?: string;
  currentCurrency: CurrencyCode;
  onCurrencyPick: (currency: CurrencyCode) => void;
  showOnlyFrankfurter?: boolean;
}) {
  const { t, getCurrencyName } = useTranslationWithUtils(['currencies']);

  const onSelect = useCallback(
    (currentValue: string) => {
      onCurrencyPick(parseCurrencyCode(currentValue));
    },
    [onCurrencyPick],
  );

  const trigger = useMemo(
    () => (
      <Button variant="outline" className="w-[70px] rounded-lg py-2 text-base">
        {currentCurrency}
      </Button>
    ),
    [currentCurrency],
  );

  const extractValue = useCallback((currency: { code: CurrencyCode }) => currency.code, []);
  const extractKey = useCallback((currency: { code: CurrencyCode }) => currency.code, []);
  const selected = useCallback(
    (currency: { code: CurrencyCode }) => currency.code === currentCurrency,
    [currentCurrency],
  );
  const renderCurrency = useCallback(
    (currency: { code: CurrencyCode }) => {
      const translatedName = getCurrencyName(currency.code);
      return (
        <>
          <p>{translatedName}</p>
          <p className="text-muted-foreground">{currency.code}</p>
        </>
      );
    },
    [getCurrencyName],
  );

  return (
    <GeneralPicker
      className={className}
      trigger={trigger}
      title={t('title')}
      placeholderText={t('placeholder')}
      noOptionsText={t('no_currency_found')}
      onSelect={onSelect}
      items={BRL_ONLY}
      extractValue={extractValue}
      extractKey={extractKey}
      selected={selected}
      render={renderCurrency}
    />
  );
}

export const CurrencyPicker = memo(CurrencyPickerInner);
