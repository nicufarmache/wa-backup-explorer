<script>
  import List, {Item, Graphic, Meta, Text, PrimaryText, SecondaryText} from '@smui/list';

  export let messageData;
</script>

<section class="message">
  <Item>
    <Text>
      <PrimaryText>{messageData.data}</PrimaryText>
      <SecondaryText>{messageData.name} {messageData.date}</SecondaryText>
    </Text>
  </Item>
</section>

<style>

</style>