import React, { useState } from 'react';
import { useTranslation } from 'next-i18next';
import { toast } from 'sonner';
import { Phone, MessageCircle, Check, X, AlertCircle } from 'lucide-react';
import { AccountButton } from './AccountButton';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { Label } from '~/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '~/components/ui/dialog';
import { Alert, AlertDescription } from '~/components/ui/alert';
import { api } from '~/utils/api';

export const WhatsAppSettings: React.FC = () => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const whatsappQuery = api.user.getWhatsAppSettings.useQuery();
  const updateWhatsAppMutation = api.user.updateWhatsAppSettings.useMutation();
  const testWhatsAppMutation = api.user.testWhatsAppConnection.useMutation();

  const handleSave = async () => {
    if (!phoneNumber.trim()) {
      toast.error(t('whatsapp.phone_required'));
      return;
    }

    // Validate Brazilian phone number format
    const cleanPhone = phoneNumber.replace(/\D/g, '');
    if (!cleanPhone.match(/^55\d{10,11}$/)) {
      toast.error(t('whatsapp.invalid_phone_format'));
      return;
    }

    try {
      await updateWhatsAppMutation.mutateAsync({
        phoneNumber: `+${cleanPhone}`,
        optIn: true
      });
      
      toast.success(t('whatsapp.settings_updated'));
      setIsEditing(false);
      whatsappQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || t('whatsapp.update_error'));
    }
  };

  const handleTestConnection = async () => {
    try {
      await testWhatsAppMutation.mutateAsync();
      toast.success(t('whatsapp.test_message_sent'));
    } catch (error: any) {
      toast.error(error.message || t('whatsapp.test_error'));
    }
  };

  const handleOptOut = async () => {
    try {
      await updateWhatsAppMutation.mutateAsync({
        phoneNumber: whatsappQuery.data?.phoneNumber || '',
        optIn: false
      });
      
      toast.success(t('whatsapp.opted_out'));
      whatsappQuery.refetch();
    } catch (error: any) {
      toast.error(error.message || t('whatsapp.opt_out_error'));
    }
  };

  const formatPhoneNumber = (phone: string) => {
    const clean = phone.replace(/\D/g, '');
    if (clean.startsWith('55')) {
      const number = clean.substring(2);
      if (number.length === 11) {
        return `+55 (${number.substring(0, 2)}) ${number.substring(2, 7)}-${number.substring(7)}`;
      } else if (number.length === 10) {
        return `+55 (${number.substring(0, 2)}) ${number.substring(2, 6)}-${number.substring(6)}`;
      }
    }
    return phone;
  };

  const currentSettings = whatsappQuery.data;
  const hasWhatsApp = !!currentSettings?.phoneNumber;
  const isOptedIn = currentSettings?.optIn ?? false;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <AccountButton>
          <MessageCircle className="size-5 text-green-600" />
          {t('whatsapp.settings_title')}
          {hasWhatsApp && isOptedIn && <Check className="size-4 text-green-500 ml-auto" />}
          {hasWhatsApp && !isOptedIn && <X className="size-4 text-red-500 ml-auto" />}
        </AccountButton>
      </DialogTrigger>
      
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageCircle className="size-5 text-green-600" />
            {t('whatsapp.settings_title')}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {t('whatsapp.privacy_disclaimer')}
            </AlertDescription>
          </Alert>

          {hasWhatsApp && !isEditing ? (
            <div className="space-y-4">
              <div>
                <Label>{t('whatsapp.current_number')}</Label>
                <div className="flex items-center justify-between p-3 border rounded-md">
                  <span>{formatPhoneNumber(currentSettings.phoneNumber)}</span>
                  <div className="flex items-center gap-2">
                    {isOptedIn ? (
                      <span className="text-green-600 text-sm flex items-center gap-1">
                        <Check className="size-4" />
                        {t('whatsapp.active')}
                      </span>
                    ) : (
                      <span className="text-red-600 text-sm flex items-center gap-1">
                        <X className="size-4" />
                        {t('whatsapp.inactive')}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <Button onClick={() => setIsEditing(true)} variant="outline" size="sm">
                  {t('whatsapp.edit_number')}
                </Button>
                <Button 
                  onClick={handleTestConnection} 
                  variant="outline" 
                  size="sm"
                  disabled={testWhatsAppMutation.isPending || !isOptedIn}
                >
                  {t('whatsapp.test_connection')}
                </Button>
                {isOptedIn ? (
                  <Button 
                    onClick={handleOptOut} 
                    variant="destructive" 
                    size="sm"
                    disabled={updateWhatsAppMutation.isPending}
                  >
                    {t('whatsapp.opt_out')}
                  </Button>
                ) : (
                  <Button 
                    onClick={() => updateWhatsAppMutation.mutateAsync({ 
                      phoneNumber: currentSettings.phoneNumber, 
                      optIn: true 
                    })} 
                    variant="default" 
                    size="sm"
                    disabled={updateWhatsAppMutation.isPending}
                  >
                    {t('whatsapp.opt_in')}
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <Label htmlFor="phone">{t('whatsapp.phone_number')}</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Phone className="size-4 text-gray-500" />
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="5511999999999"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="flex-1"
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {t('whatsapp.phone_format_hint')}
                </p>
              </div>

              <div className="flex gap-2">
                <Button 
                  onClick={handleSave} 
                  disabled={updateWhatsAppMutation.isPending}
                  className="flex-1"
                >
                  {updateWhatsAppMutation.isPending ? t('common.saving') : t('common.save')}
                </Button>
                {isEditing && (
                  <Button 
                    onClick={() => {
                      setIsEditing(false);
                      setPhoneNumber('');
                    }} 
                    variant="outline"
                  >
                    {t('common.cancel')}
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
