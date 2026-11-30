<script lang="ts">
  import { TYPE } from '../consts';
  import type { MessageData } from '../types';
  import Bubble from './Bubble.svelte';
  import Name from './Name.svelte';
  import Quote from './Quote.svelte';
  import Thumbnail from './Thumbnail.svelte';
  import LinkPreview from './LinkPreview.svelte';
  import Status from './Status.svelte';
  import Unknown from '../types/Unknown.svelte';
  import Deleted from '../types/Deleted.svelte';
  import Text from '../types/Text.svelte';
  import Image from '../types/Image.svelte';
  import Audio from '../types/Audio.svelte';
  import Video from '../types/Video.svelte';
  import Gif from '../types/Gif.svelte';
  import Sticker from '../types/Sticker.svelte';
  import FileMsg from '../types/File.svelte';
  import Poll from '../types/Poll.svelte';
  import EventMsg from '../types/Event.svelte';
  import Location from '../types/Location.svelte';
  import Contact from '../types/Contact.svelte';
  import Call from '../types/Call.svelte';
  import Album from '../types/Album.svelte';
  import VideoNote from '../types/VideoNote.svelte';
  import ViewOnce from '../types/ViewOnce.svelte';
  import Template from '../types/Template.svelte';
  import Time from './Time.svelte';

  let { messageData, isChat }: { messageData: MessageData; isChat: boolean } = $props();

  const templateTypes: number[] = [
    TYPE.TEMPLATE_IMAGE,
    TYPE.TEMPLATE_TEXT,
    TYPE.TEMPLATE_VIDEO,
    TYPE.INTERACTIVE_LIST,
    TYPE.INTERACTIVE_LIST_REPLY,
    TYPE.BUTTONS_RESPONSE,
    TYPE.INTERACTIVE,
    TYPE.TEMPLATE_MEDIA,
    TYPE.NEWSLETTER_VIDEO,
  ];
</script>

<Bubble {messageData}>
  {#if isChat && !messageData.isSent && !messageData.isStatus && (messageData.isFirstFromUser || messageData.message_type !== TYPE.TEXT || messageData.hasQuote)}
    <Name color={messageData.color}>{messageData.name}</Name>
  {/if}
  {#if messageData.hasQuote}
    <Quote {messageData} />
  {/if}
  {#if messageData.link_preview}
    <LinkPreview preview={messageData.link_preview} thumbnail={messageData.thumbnail} />
  {:else if messageData.thumbnail && messageData.message_type !== TYPE.FILE}
    <Thumbnail {messageData} />
  {/if}

  {#if messageData.isStatus}
    <Status {messageData} />
  {:else if messageData.message_type === TYPE.TEXT}
    <Text {messageData} />
  {:else if messageData.message_type === TYPE.IMAGE}
    <Image {messageData} />
  {:else if messageData.message_type === TYPE.AUDIO}
    <Audio {messageData} />
  {:else if messageData.message_type === TYPE.VIDEO}
    <Video {messageData} />
  {:else if messageData.message_type === TYPE.GIF}
    <Gif {messageData} />
  {:else if messageData.message_type === TYPE.FILE}
    <FileMsg {messageData} />
  {:else if messageData.message_type === TYPE.STICKER}
    <span></span>
  {:else if messageData.message_type === TYPE.DELETED || messageData.message_type === TYPE.ADMIN_REVOKED}
    <Deleted {messageData} />
  {:else if messageData.message_type === TYPE.POLL}
    <Poll {messageData} />
  {:else if messageData.message_type === TYPE.EVENT}
    <EventMsg {messageData} />
  {:else if messageData.message_type === TYPE.LOCATION || messageData.message_type === TYPE.LIVE_LOCATION}
    <Location {messageData} />
  {:else if messageData.message_type === TYPE.CONTACT || messageData.message_type === TYPE.MULTI_CONTACT}
    <Contact {messageData} />
  {:else if messageData.message_type === TYPE.CALL || messageData.message_type === TYPE.MISSED_CALL || messageData.message_type === TYPE.CALL_LOG}
    <Call {messageData} />
  {:else if messageData.message_type === TYPE.ALBUM}
    <Album {messageData} />
  {:else if messageData.message_type === TYPE.VIDEO_NOTE}
    <VideoNote {messageData} />
  {:else if messageData.message_type === TYPE.VIEW_ONCE_IMAGE || messageData.message_type === TYPE.VIEW_ONCE_VIDEO || messageData.message_type === TYPE.VIEW_ONCE_AUDIO}
    <ViewOnce {messageData} />
  {:else if templateTypes.includes(messageData.message_type) || messageData.template}
    <Template {messageData} />
  {:else if messageData.message_type === TYPE.WAITING_FOR_MESSAGE || messageData.message_type === TYPE.FUTURE_PROOF}
    <div class="px-2.5 py-1.5 text-xs italic opacity-60">
      Waiting for this message. This may take a while.
      <Time {messageData} />
    </div>
  {:else if messageData.message_type === TYPE.EPHEMERAL_SETTING}
    <div class="px-2.5 py-1.5 text-xs italic opacity-65">
      Disappearing messages setting updated
      <Time {messageData} />
    </div>
  {:else}
    <Unknown {messageData} />
  {/if}

  {#snippet outside()}
    {#if messageData.message_type === TYPE.STICKER}
      <Sticker {messageData} />
    {/if}
  {/snippet}
</Bubble>
