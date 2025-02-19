<script>
	import { auth } from '$lib/firebase.client';
    import { Button } from 'flowbite-svelte';
	import { authHandlers, authStore } from '../../stores/authStore';

    let username;

    authStore.subscribe(curr => {
    if (curr?.currentUser?.email) {
        username = curr.currentUser.email.split('@')[0]; // Extract username before '@'
    }
});
</script>

<main>
    {#if $authStore.currentUser}
    <header class = "layout-header">
        <ul class = 'pages'>
            <a href = '/Workplace'> WorkPlace </a>
            <a href = '/Employee'>Employees </a>
            <a href = '/Home'> Home </a>
        </ul>

        <div class = "profile">
            <h4>{username}</h4>
            <Button class = 'logout' onclick ={authHandlers.logout}> Logout</Button>
        </div>
    </header>
    
    <slot/>
    
    {:else}
        <div class  = "loading">Loading...</div>
    {/if}
</main>


<style>
    .layout-header {
    background-color: #1D5191;
    display: flex;
    flex-direction: row;
    align-items: center;
    color: white;
    font-size: 30px;
    padding: 10px;
}

.pages {
    display: flex;
    flex-direction: row;
    gap: 10%;
    padding-left: 10dvh;
}

.profile {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center; 
    font-size: small;
    text-align: center;
    margin-left: auto; 
    width: 25%;
}

.loading {
    display: flex;
    align-items: center;
    justify-content: center;
}
</style>

