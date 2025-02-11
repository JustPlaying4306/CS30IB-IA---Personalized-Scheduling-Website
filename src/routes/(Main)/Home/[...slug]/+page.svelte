<script>
    import {page} from '$app/stores'
    console.log ($page.params.slug)

    const slugArr = $page.params.slug.split('/')
</script>

<main>
    {#if slugArr.length === 1}
    <h1>Viewing docs for {slugArr[0]}</h1>
    
    {:else if slugArr.length === 2}
    <h1> Viewing docs for {slugArr [0]} {slugArr [1]}</h1>
    {/if}
</main>

<style>





</style>