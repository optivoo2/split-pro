import React, { useState } from 'react';
import { Button } from '~/components/ui/button';
import { PixPaymentModal } from './PixPaymentModal';
import { api } from '~/utils/api';
import { toast } from 'sonner';
import { Zap } from 'lucide-react';
import { useTranslation } from 'next-i18next';

interface PixPaymentButtonProps {
  amount: bigint;
  receiverId: number;
  receiverName: string;
  groupId?: number;
  onPaymentComplete?: () => void;
}

export const PixPaymentButton: React.FC<PixPaymentButtonProps> = ({
  amount,
  receiverId,
  receiverName,
  groupId,
  onPaymentComplete
}) => {
  const { t } = useTranslation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [paymentData, setPaymentData] = useState<any>(null);

  const createPaymentMutation = api.pix.createPayment.useMutation();
  const confirmPaymentMutation = api.pix.confirmPayment.useMutation();

  const handleOpenModal = async () => {
    try {
      // Cria o pagamento PIX
      const result = await createPaymentMutation.mutateAsync({
        receiverId,
        amount,
        description: `Pagamento para ${receiverName}`,
        groupId
      });

      if ((result as any)?.success) {
        setPaymentData(result as any);
        setIsModalOpen(true);
      }
    } catch (error: any) {
      toast.error(error.message || 'Erro ao gerar pagamento PIX');
    }
  };

  const handleConfirmPayment = async () => {
    if (!paymentData?.payment?.correlationId) {return;}

    try {
      await confirmPaymentMutation.mutateAsync({
        correlationId: paymentData.payment.correlationId
      });

      toast.success(t('pix.payment_registered'));
      setIsModalOpen(false);
      onPaymentComplete?.();
    } catch (error: any) {
      toast.error(error.message || 'Erro ao confirmar pagamento');
    }
  };

  return (
    <>
      <Button
        onClick={handleOpenModal}
        variant="default"
        size="sm"
        className="bg-green-600 hover:bg-green-700"
        disabled={createPaymentMutation.isPending}
      >
        <Zap className="h-4 w-4 mr-1" />
        Pagar com PIX
      </Button>

      {paymentData && (
        <PixPaymentModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          amount={amount}
          receiverName={receiverName}
          receiverPixKey={paymentData.payment?.pixKey}
          qrCode={paymentData.qrCode}
          // paymentLink removido com Mercado Pago
          onConfirmPayment={handleConfirmPayment}
        />
      )}
    </>
  );
};
