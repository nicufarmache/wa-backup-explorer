<script lang="ts">
  import Unknown from '../types/Unknown.svelte';
  import { ACTION_TYPE } from '../consts';
  import type { MessageData } from '../types';

  let { messageData }: { messageData: MessageData } = $props();
</script>

{#if messageData.action_type === ACTION_TYPE.CHANGE_STATUS}
  <div class="px-2.5 py-0.5 text-[0.8em] break-words opacity-70">
    {messageData.name} changed the status to ″{messageData.text_data}″
  </div>
{:else if messageData.action_type === ACTION_TYPE.CHANGE_GROUP_ICON}
  <div class="px-2.5 py-0.5 text-[0.8em] break-words opacity-70">
    {messageData.name} changed the group's icon
  </div>
{:else if messageData.action_type === ACTION_TYPE.ADDED_YOU}
  <div class="px-2.5 py-0.5 text-[0.8em] break-words opacity-70">
    {messageData.name} added you
  </div>
{:else if messageData.action_type === ACTION_TYPE.CODE_CHANGED}
  <div class="px-2.5 py-0.5 text-[0.8em] break-words opacity-70">
    Your security code with {messageData.name} changed
  </div>
{:else if messageData.action_type === ACTION_TYPE.MESSAGES_ARE_ENCRYPTED}
  <div class="px-2.5 py-0.5 text-[0.8em] break-words opacity-70">
    Messages are end-to-end encrypted
  </div>
{:else}
  <Unknown {messageData} />
{/if}
