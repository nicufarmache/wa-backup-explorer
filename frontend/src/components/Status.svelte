<script lang="ts">
  import { ACTION_TYPE } from '../consts';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();

  const text = $derived.by(() => {
    const actor = messageData.name || 'Someone';
    const sys = messageData.system_info;
    const targets = sys?.participants?.length ? sys.participants.join(', ') : null;
    const at = messageData.action_type;

    switch (at) {
      case ACTION_TYPE.GROUP_SUBJECT_CHANGED:
        return sys?.old_data
          ? `${actor} changed the subject from "${sys.old_data}" to "${messageData.text_data ?? ''}"`
          : `${actor} changed the subject to "${messageData.text_data ?? ''}"`;
      case ACTION_TYPE.GROUP_USER_REMOVED:
        return sys?.is_me_joined
          ? `${actor} added you`
          : targets
            ? `${actor} added ${targets}`
            : `${actor} updated group members`;
      case ACTION_TYPE.GROUP_USER_LEFT:
        return `${targets || actor} left`;
      case ACTION_TYPE.CHANGE_GROUP_ICON:
        return `${actor} changed this group's icon`;
      case ACTION_TYPE.GROUP_BROADCAST_CREATED:
        return `${actor} created a broadcast list`;
      case ACTION_TYPE.NUMBER_CHANGED:
        if (sys?.old_number && sys?.new_number) {
          return `${actor} changed their phone number from ${sys.old_number} to ${sys.new_number}`;
        }
        return `${actor} changed their phone number`;
      case ACTION_TYPE.CHANGE_STATUS:
        return messageData.text_data
          ? `${actor} created group "${messageData.text_data}"`
          : `${actor} created this group`;
      case ACTION_TYPE.ADDED_YOU:
        return targets ? `${actor} added ${targets}` : `${actor} added you`;
      case ACTION_TYPE.GROUP_USER_REMOVED_ALT:
      case ACTION_TYPE.GROUP_USER_REMOVED_BY:
        return targets ? `${actor} removed ${targets}` : `${actor} removed a member`;
      case ACTION_TYPE.GROUP_PROMOTED_ADMIN:
        return targets ? `${targets} is now an admin` : `You're now an admin`;
      case ACTION_TYPE.GROUP_DEMOTED_ADMIN:
        return targets ? `${targets} is no longer an admin` : `You're no longer an admin`;
      case ACTION_TYPE.CODE_CHANGED:
        return `Your security code with ${actor} changed`;
      case ACTION_TYPE.GROUP_JOINED_VIA_LINK:
        return `${targets || actor} joined using this group's invite link`;
      case ACTION_TYPE.GROUP_DESCRIPTION_CHANGED:
        return `${actor} changed the group description`;
      case ACTION_TYPE.GROUP_RESTRICT_CHANGED:
        return `${actor} changed group settings to allow only admins to edit group info`;
      case ACTION_TYPE.GROUP_ANNOUNCE_CHANGED:
        return `${actor} changed group settings to allow only admins to send messages`;
      case ACTION_TYPE.GROUP_NO_FREQUENTLY_FORWARDED:
        return `${actor} updated group forwarding settings`;
      case ACTION_TYPE.GROUP_ANNOUNCE_OFF:
        return `${actor} changed group settings to allow all members to send messages`;
      case ACTION_TYPE.GROUP_RESTRICT_OFF:
        return `${actor} changed group settings to allow all members to edit group info`;
      case ACTION_TYPE.BUSINESS_ACCOUNT_UPDATE:
      case ACTION_TYPE.BUSINESS_VERIFIED:
      case ACTION_TYPE.BUSINESS_TRANSITION:
        return `This chat is with a business account${sys?.old_data ? ` (${sys.old_data})` : ''}`;
      case ACTION_TYPE.EPHEMERAL_CHANGED:
        return `${actor} updated disappearing messages`;
      case ACTION_TYPE.DEVICE_CHANGED:
        return `${actor}'s security code changed (linked devices updated)`;
      case ACTION_TYPE.MESSAGES_ARE_ENCRYPTED:
        return 'Messages and calls are end-to-end encrypted';
      case ACTION_TYPE.BUSINESS_PRIVACY:
        return sys?.business_name
          ? `${sys.business_name} uses a secure service from Meta to manage this chat`
          : 'This business uses a secure service from Meta to manage this chat';
      case ACTION_TYPE.LINKED_GROUP_CALL:
        return `${actor} started a ${sys?.is_video_call ? 'video' : 'voice'} call`;
      case ACTION_TYPE.COMMUNITY_LINK_CHANGED:
        return 'Community group settings updated';
      case ACTION_TYPE.CONTACT_BLOCKED:
        return sys?.is_blocked === false ? 'You unblocked this contact' : 'You blocked this contact';
      case ACTION_TYPE.EVENT_UPDATED:
        return sys?.event_name ? `Event "${sys.event_name}" was updated` : 'An event was updated';
      default:
        if (sys?.old_username || sys?.new_username) {
          return `${sys.display_name || actor} changed their username${sys.new_username ? ` to @${sys.new_username}` : ''}`;
        }
        if (messageData.text_data) {
          return `${messageData.text_data}`;
        }
        return `System event (action ${at ?? 'unknown'})`;
    }
  });
</script>

<div class="px-2.5 py-0.5 text-center text-[0.8em] break-words opacity-80">
  {text}
</div>
