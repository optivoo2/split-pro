import { UserPlusIcon } from '@heroicons/react/24/solid';
import { type Group, type GroupUser } from '@prisma/client';
import { clsx } from 'clsx';
import { CheckIcon, SendIcon } from 'lucide-react';
import React, { useCallback, useState } from 'react';
import { useTranslation } from 'next-i18next';
import { z } from 'zod';

import { Button } from '~/components/ui/button';
import { AppDrawer } from '~/components/ui/drawer';
import { api } from '~/utils/api';

import { EntityAvatar } from '../ui/avatar';
import { Input } from '../ui/input';
import { env } from '~/env';

const AddMembers: React.FC<{
  enableSendingInvites: boolean;
  group: (Group & { groupUsers: GroupUser[] }) | null | undefined;
  children: React.ReactNode;
}> = ({ group, children, enableSendingInvites }) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [userIds, setUserIds] = useState<Record<number, boolean>>({});
  const [inputValue, setInputValue] = useState('');

  const [debouncedQ, setDebouncedQ] = useState('');
  React.useEffect(() => {
    const h = setTimeout(() => setDebouncedQ(inputValue), 350);
    return () => clearTimeout(h);
  }, [inputValue]);
  const searchContacts = api.user.searchContacts.useQuery(
    { q: debouncedQ, excludeGroupId: group?.id },
    { enabled: !!group }
  );
  const addMembersMutation = api.group.addMembers.useMutation();
  const addFriendMutation = api.user.inviteFriend.useMutation();
  const addPhoneMutation = api.user.inviteFriendByPhone.useMutation();

  const utils = api.useUtils();

  if (!group) {
    return null;
  }

  const groupUserMap = group.groupUsers.reduce(
    (acc, gu) => {
      acc[gu.userId] = true;
      return acc;
    },
    {} as Record<string, boolean>,
  );

  const filteredUsers = searchContacts.data?.filter((friend) => !groupUserMap[friend.id]);

  function onUserSelect(userId: number) {
    setUserIds((prev) => ({ ...prev, [userId]: !prev[userId] }));
  }

  const onSave = useCallback(
    (userIds: Record<number, boolean>) => {
      const users = [];

      for (const userId of Object.keys(userIds)) {
        if (userIds[parseInt(userId)]) {
          users.push(parseInt(userId));
        }
      }

      setInputValue('');

      if (0 === users.length) {
        return;
      }

      addMembersMutation.mutate(
        {
          groupId: group.id,
          userIds: users,
        },
        {
          onSuccess: () => {
            utils.group.getGroupDetails.invalidate({ groupId: group.id }).catch(console.error);
          },
        },
      );
      setOpen(false);
      setUserIds({});
    },
    [addMembersMutation, group.id, utils],
  );

  const isEmail = z.string().email().safeParse(inputValue);
  const phoneDigits = inputValue.replace(/\D/g, '');
  const isBRPhone =
    /^55\d{10,11}$/.test(phoneDigits) ||
    /^\d{11}$/.test(phoneDigits) ||
    /^\+55\d{10,11}$/.test(inputValue.replace(/\s/g, ''));

  function onAddEmailClick(invite = false) {
    if (isEmail.success) {
      addFriendMutation.mutate(
        { email: inputValue.toLowerCase(), sendInviteEmail: invite },
        {
          onSuccess: (user) => {
            onSave({ ...userIds, [user.id]: true });
          },
        },
      );
    }
  }

  async function onAddPhoneClick(sendInviteWhatsApp = true) {
    if (!isBRPhone) {return;}
    try {
      const tokens = inputValue
        .split(/[\s,]+/)
        .map((t) => t.trim())
        .filter(Boolean);

      const created: Record<number, boolean> = { ...userIds };
      for (const token of tokens) {
        const user = await addPhoneMutation.mutateAsync({ phone: token, sendInviteWhatsApp });
        if (user?.id) {created[user.id] = true;}
      }
      onSave(created);
    } catch (e) {
      console.error(e);
    }
  }

  const handleTriggerClick = useCallback(() => setOpen(true), []);

  const handleActionClick = useCallback(() => onSave(userIds), [onSave, userIds]);

  const handleClose = useCallback(() => setOpen(false), []);

  return (
    <AppDrawer
      trigger={children}
      onTriggerClick={handleTriggerClick}
      title={t('group_details.no_members.add_members_details.title')}
      leftAction={t('actions.cancel')}
      actionTitle={t('actions.save')}
      actionOnClick={handleActionClick}
      className="h-[85vh]"
      shouldCloseOnAction
      onClose={handleClose}
      onOpenChange={(state) => state !== open && setOpen(state)}
    >
      <Input
        className="mt-8 w-full text-lg"
        placeholder={t('group_details.no_members.add_members_details.placeholder')}
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
      />
      <div>
        <div className="mt-1 text-orange-600">
          {enableSendingInvites && !env.NEXT_PUBLIC_IS_CLOUD_DEPLOYMENT
            ? t('group_details.no_members.add_members_details.warning')
            : t('group_details.no_members.add_members_details.note')}
        </div>

        <div className="flex justify-center gap-4">
          {enableSendingInvites && (
            <Button
              className="mt-4 w-full text-cyan-500"
              variant="outline"
              disabled={!isEmail.success}
              onClick={() => onAddEmailClick(true)}
            >
              <SendIcon className="mr-2 h-4 w-4" />
              {isEmail.success
                ? t('group_details.no_members.add_members_details.send_invite')
                : t('errors.valid_email')}
            </Button>
          )}
          <Button
            className="mt-4 w-full text-cyan-500"
            variant="outline"
            disabled={!isEmail.success}
            onClick={() => onAddEmailClick(false)}
          >
            <UserPlusIcon className="mr-2 h-4 w-4" />
            {isEmail.success
              ? t('group_details.no_members.add_members_details.add_to_split_pro')
              : t('errors.valid_email')}
          </Button>
        </div>
        <div className="mt-3 flex justify-center gap-4">
          <Button
            className="mt-1 w-full text-green-600"
            variant="outline"
            disabled={!isBRPhone}
            onClick={() => onAddPhoneClick(true)}
          >
            <UserPlusIcon className="mr-2 h-4 w-4" />
            {isBRPhone
              ? t('group_details.no_members.add_members_details.add_by_whatsapp')
              : t('errors.valid_phone')}
          </Button>
        </div>
      </div>
      <div className="mt-4 flex flex-col gap-4">
        {filteredUsers?.map((friend) => (
          <Button
            variant="ghost"
            key={friend.id}
            className="focus:text-foreground flex items-center justify-between px-0"
            onClick={() => onUserSelect(friend.id)}
          >
            <div className={clsx('flex items-center gap-2 rounded-md py-1.5')}>
              <EntityAvatar entity={friend} />
              <p>{friend.name ?? friend.email}</p>
            </div>
            <div>{userIds[friend.id] ? <CheckIcon className="text-primary h-4 w-4" /> : null}</div>
          </Button>
        ))}
      </div>
    </AppDrawer>
  );
};

export default AddMembers;
