import { type NextApiRequest, type NextApiResponse } from 'next';

/**
 * Webhook handler para notificações do Mercado Pago
 * 
 * IMPORTANTE: Este webhook NÃO processa dinheiro!
 * Apenas recebe notificações de que um pagamento foi feito
 * O dinheiro vai DIRETO do pagador para o recebedor
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Apenas aceita POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // 🔒 PROTEÇÃO NÃO-CUSTODIAL: Desabilitar processamento de webhooks em todos os ambientes
  console.warn('🚨 WEBHOOK MERCADO PAGO DESABILITADO: Modelo não-custodial ativo. Ignorando evento.');
  return res.status(200).json({
    success: false,
    message: 'Webhook ignorado - modo não-custodial ativo',
  });

}

