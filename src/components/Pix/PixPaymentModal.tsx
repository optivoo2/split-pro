import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '~/components/ui/dialog';
import { Button } from '~/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '~/components/ui/alert';
import { AlertTriangle, CheckCircle, Copy, ExternalLink, InfoIcon } from 'lucide-react';
import { formatCurrency } from '~/utils/numbers';
import { toast } from 'sonner';

interface PixPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  amount: bigint;
  receiverName: string;
  receiverPixKey?: string;
  qrCode?: string;
  // paymentLink removido com Mercado Pago
  onConfirmPayment: () => void;
}

export const PixPaymentModal: React.FC<PixPaymentModalProps> = ({
  isOpen,
  onClose,
  amount,
  receiverName,
  receiverPixKey,
  qrCode,
  
  onConfirmPayment
}) => {
  const [hasRead, setHasRead] = useState(false);
  const [isPaying, setIsPaying] = useState(false);

  const handleCopyPixKey = () => {
    if (receiverPixKey) {
      navigator.clipboard.writeText(receiverPixKey);
      toast.success('Chave PIX copiada!');
    }
  };

  const handlePaymentConfirm = () => {
    setIsPaying(true);
    onConfirmPayment();
    setTimeout(() => {
      setIsPaying(false);
      toast.success('Pagamento registrado! Aguardando confirmação.');
      onClose();
    }, 1500);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl">💸 Pagamento PIX</DialogTitle>
          <DialogDescription>
            Pague {formatCurrency(amount)} para {receiverName}
          </DialogDescription>
        </DialogHeader>

        {/* DISCLAIMER NÃO-CUSTODIAL OBRIGATÓRIO */}
        <Alert className="border-orange-600 bg-orange-50">
          <AlertTriangle className="h-5 w-5 text-orange-700" />
          <AlertTitle className="text-orange-900 font-bold">🔒 PAGAMENTO NÃO-CUSTODIAL</AlertTitle>
          <AlertDescription className="text-orange-800 mt-3 space-y-3">
            <div className="bg-white p-3 rounded border border-orange-200">
              <p className="font-bold text-orange-900 mb-2">O PIXME É UM COORDENADOR, NÃO UM PROCESSADOR!</p>
              <ul className="list-disc list-inside space-y-1 text-sm">
                <li>💰 Seu dinheiro vai <strong>DIRETO</strong> para {receiverName}</li>
                <li>🚫 O PIXME <strong>JAMAIS recebe</strong> seu dinheiro</li>
                <li>🚫 O PIXME <strong>JAMAIS retém</strong> valores</li>
                <li>📝 Nós apenas <strong>registramos</strong> que o pagamento foi feito</li>
                <li>🔄 E <strong>atualizamos os saldos</strong> do grupo</li>
              </ul>
            </div>
            <p className="text-xs font-medium">
              <strong>Funcionamento:</strong> Você usa o PIX do seu banco → paga direto para {receiverName} → 
              confirma no PIXME → nós atualizamos os saldos. Simples e transparente!
            </p>
          </AlertDescription>
        </Alert>

        {/* Checkbox de confirmação OBRIGATÓRIO */}
        <div className="flex items-start space-x-3 bg-gray-50 p-3 rounded-lg border-2 border-gray-300">
          <input
            type="checkbox"
            id="disclaimer"
            checked={hasRead}
            onChange={(e) => setHasRead(e.target.checked)}
            className="mt-1 w-4 h-4"
            required
          />
          <label htmlFor="disclaimer" className="text-sm text-gray-800 font-medium">
            ✅ <strong>Confirmo que entendi:</strong> Meu pagamento vai <strong>DIRETO</strong> para {receiverName}. 
            O PIXME <strong>NÃO recebe meu dinheiro</strong> e apenas coordena o registro do pagamento.
          </label>
        </div>

        {/* Opções de pagamento */}
        {hasRead && (
          <div className="space-y-4 mt-4">
            {/* QR Code */}
            {qrCode && (
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-2">Escaneie o QR Code no seu app bancário:</p>
                <div className="bg-white p-4 rounded-lg border">
                  <img src={qrCode} alt="QR Code PIX" className="mx-auto" />
                </div>
              </div>
            )}

            {/* Chave PIX */}
            {receiverPixKey && (
              <div className="space-y-2">
                <p className="text-sm text-gray-600">Ou copie a chave PIX:</p>
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={receiverPixKey}
                    readOnly
                    className="flex-1 px-3 py-2 border rounded-md bg-gray-50"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={handleCopyPixKey}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}

            {/* Link de pagamento removido com Mercado Pago */}

            {/* Valor a pagar */}
            <div className="bg-gray-50 p-3 rounded-md">
              <p className="text-sm text-gray-600">Valor a pagar:</p>
              <p className="text-2xl font-bold text-green-600">
                {formatCurrency(amount)}
              </p>
            </div>

            {/* Botões de ação */}
            <div className="flex space-x-2">
              <Button
                variant="outline"
                onClick={onClose}
                className="flex-1"
                disabled={isPaying}
              >
                Cancelar
              </Button>
              <Button
                onClick={handlePaymentConfirm}
                className="flex-1 bg-green-600 hover:bg-green-700"
                disabled={isPaying}
              >
                {isPaying ? (
                  <>Registrando...</>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Já paguei
                  </>
                )}
              </Button>
            </div>

            {/* Nota adicional */}
            <div className="text-xs text-gray-500 text-center">
              <InfoIcon className="h-3 w-3 inline mr-1" />
              Após pagar, clique em "Já paguei" para registrar o pagamento
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
