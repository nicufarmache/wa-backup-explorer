<script>
  import { afterUpdate } from 'svelte';
  import TopAppBar, {Row, Section, Title} from '@smui/top-app-bar';
  import List from '@smui/list';
  import SvelteInfiniteScroll from "svelte-infinite-scroll";
  import axios from 'axios';

  import Message from '../components/Message.svelte';

  export let selectedChat;

  let messageList = [];
  let chatName = '';
  let limit;
  let limitStep = 100;
  let hasMore = false;
  let firstTime = false;
  let shouldScrollToBottom = false;
  let shouldKeepScrollPosition = false;
  let previousScrollHeight;
  let previousScrollTop;
  let containerEl;

  const generateColor = (colorIndex) => (colorIndex===null) ? '#777777' : `hsl(${colorIndex * 105 % 360}, 50%, 50%)`;

  const processMessages = (list) => {
    let lastUser = null;
    let lastDate = null;
    return list.map(dbLine => {
      const newLine = dbLine;
      newLine.date = Intl.DateTimeFormat(undefined, {dateStyle: "long"}).format(dbLine.timestamp);
      newLine.time = Intl.DateTimeFormat(undefined, {timeStyle: "short"}).format(dbLine.timestamp);
      newLine.name = dbLine.user && '+' + dbLine.user;
      if (dbLine.contact) {
        newLine.name = dbLine.contact.name
      }
      newLine.memberIndex = dbLine.user && dbLine.user % 10000 || null
      newLine.color = generateColor(newLine.memberIndex);
      newLine.isStatus = (dbLine.from_me === 1) && (dbLine.status === 6);
      newLine.isSent = (dbLine.from_me === 1) && (dbLine.status !== 6);
      newLine.hasQuote = !!dbLine.quoted;

      if (newLine.hasQuote) {
        newLine.quoted.name = dbLine.quoted.user && '+' + dbLine.quoted.user;
        if (dbLine.quoted.contact) {
          newLine.quoted.name = dbLine.quoted.contact.name
        }
        newLine.quoted.memberIndex = dbLine.quoted.user && dbLine.quoted.user % 10000 || null
        newLine.quoted.color = generateColor(newLine.quoted.memberIndex);
      }

      //calculate firts
      newLine.isFirstOnDay = (lastDate !== newLine.date);
      lastDate = newLine.date;
      if(!newLine.isStatus) {
        newLine.isFirstFromUser = (lastUser !== dbLine.user);
        lastUser = dbLine.user;
      }
      return newLine;
    })
  }

  const loadMore = () => {
    hasMore = false;

    if(firstTime) {
      limit = limitStep;
    } else {
      limit += limitStep;
    }

    chatName = selectedChat.name;
    axios.get(`/v1/messages/${selectedChat.id}/0/${limit}`)
      .then(function (response) {
        messageList = processMessages(response.data.messages.reverse());
        shouldScrollToBottom = firstTime
        shouldKeepScrollPosition = !firstTime
        previousScrollHeight = containerEl.scrollHeight;
        previousScrollTop = containerEl.scrollTop;
        firstTime = false;
        hasMore = true;
      })
      .catch(function (error) {
        console.log(error);
      })
  }

  $: {
    if(selectedChat){
      firstTime = true;
      loadMore();
    }
  }

  afterUpdate(() => {
    if (shouldScrollToBottom) {
      containerEl.scrollTo(0, containerEl.scrollHeight);
      shouldScrollToBottom = false;
    }
    if(shouldKeepScrollPosition) {
      containerEl.scrollTo(0, containerEl.scrollHeight - previousScrollHeight + previousScrollTop);
      shouldKeepScrollPosition = false
    }
  });

</script>

<section class="messages">
  <TopAppBar variant="static" color='primary'>
    <Row>
      <Section>
        <Title>{chatName}</Title>
      </Section>
    </Row>
  </TopAppBar>
  {#if selectedChat}
    <div class="messages__list" bind:this={containerEl}>
      <List>
        {#each messageList as item, itemIndex}
          <Message isChat={selectedChat.isChat} messageData={item}></Message>
        {/each}
      </List>
      <SvelteInfiniteScroll threshold={100} on:loadMore={loadMore} reverse={true} hasMore={hasMore} />
    </div>
  {/if}

</section>

<style>
  .messages {
    width: 100%;
    height: 100vh;
    display: flex;
    flex-direction: column;
    background-color: #e8e0ca;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='35' height='35' viewBox='0 0 800 800'%3E%3Cg fill='none' stroke='%23DBDBDB' stroke-width='18.9'%3E%3Cpath d='M769 229L1037 260.9M927 880L731 737 520 660 309 538 40 599 295 764 126.5 879.5 40 599-197 493 102 382-31 229 126.5 79.5-69-63'/%3E%3Cpath d='M-31 229L237 261 390 382 603 493 308.5 537.5 101.5 381.5M370 905L295 764'/%3E%3Cpath d='M520 660L578 842 731 737 840 599 603 493 520 660 295 764 309 538 390 382 539 269 769 229 577.5 41.5 370 105 295 -36 126.5 79.5 237 261 102 382 40 599 -69 737 127 880'/%3E%3Cpath d='M520-140L578.5 42.5 731-63M603 493L539 269 237 261 370 105M902 382L539 269M390 382L102 382'/%3E%3Cpath d='M-222 42L126.5 79.5 370 105 539 269 577.5 41.5 927 80 769 229 902 382 603 493 731 737M295-36L577.5 41.5M578 842L295 764M40-201L127 80M102 382L-261 269'/%3E%3C/g%3E%3Cg fill='%23E1E1E1'%3E%3Ccircle cx='769' cy='229' r='25'/%3E%3Ccircle cx='539' cy='269' r='25'/%3E%3Ccircle cx='603' cy='493' r='25'/%3E%3Ccircle cx='731' cy='737' r='25'/%3E%3Ccircle cx='520' cy='660' r='25'/%3E%3Ccircle cx='309' cy='538' r='25'/%3E%3Ccircle cx='295' cy='764' r='25'/%3E%3Ccircle cx='40' cy='599' r='25'/%3E%3Ccircle cx='102' cy='382' r='25'/%3E%3Ccircle cx='127' cy='80' r='25'/%3E%3Ccircle cx='370' cy='105' r='25'/%3E%3Ccircle cx='578' cy='42' r='25'/%3E%3Ccircle cx='237' cy='261' r='25'/%3E%3Ccircle cx='390' cy='382' r='25'/%3E%3C/g%3E%3C/svg%3E");
  }
  .messages__list{
    overflow: auto;
  }
</style>