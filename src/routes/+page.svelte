<script>
    import { Button } from 'flowbite-svelte';
    import { authHandlers, authStore } from "../stores/authStore";

    let Password = '';
    let Username = '';
    let invalidUser = false; // Only for authentication failures

    $: disabled = (Password === '') || (Username === '');

    async function handleSubmit() {
        // Reset error states
        invalidUser = false;

        // Attempt authentication
        try {
            await authHandlers.login(`${Username}@example.com`, Password);
            if ($authStore.currentUser) {
                window.location.href = "./Home";    //Go To Function
                console.log($authStore.currentUser);
            }
        } catch (error) {
            console.log(error);
            invalidUser = true; // Only set for authentication failures
        }
    }

    const keyIsPressed = (event) => {
        if (event.key === 'Enter' && !disabled) {
            handleSubmit();
        }
    };
</script>

<svelte:window on:keydown={keyIsPressed} />

<main>
    <div class="rectangle">
        <div class="Bulk">
            <h1>Hello!</h1>
            <h2>Please Login to Get Started</h2>
            <form>
                <label>
                    <input placeholder="Username" class="text-center textBox" id="Username" autocomplete="off" type="text" bind:value={Username} />
                </label>
                <label>
                    <input placeholder="Password" class="text-center textBox" id="Password" autocomplete="off" type="password" bind:value={Password} />
                </label>

                {#if invalidUser}
                    <div class="invalid">Invalid username or password.</div>
                {/if}
            </form>
            <Button on:click={handleSubmit} {disabled}>Login</Button>
        </div>
    </div>
</main>

<style>
    .rectangle {
        border-radius: 15px;
        box-shadow: 5px 5px 20px black;
        height: 65%;
        width: 40%;
        background-color: white;
    }

    .Bulk {
        margin-top: 12.5%;
        display: flex;
        flex-direction: column;
        gap: 10px;
        justify-content: center;
        align-items: center;
    }

    .invalid {
        color: red;
    }

    form {
        display: grid;
        gap: 5px;
        text-align: center;
        width: 50%;
    }

    h1 {
        place-self: center;
        font-size: 50px;
        font-weight: bold;
        color: coral;
        margin-bottom: -5px;
    }

    h2 {
        place-self: center;
        color: black;
        margin-bottom: 10px;
    }

    main {
        background-color: #ef7710;
        height: 100vh;
        display: flex;
        justify-content: center;
        align-items: center;
    }
</style>