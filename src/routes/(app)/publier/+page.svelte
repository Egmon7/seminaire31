<script>
  import PostComposer from '#lib/components/PostComposer.svelte';

  let { data, form } = $props();
</script>

<PostComposer {data} {form} />
