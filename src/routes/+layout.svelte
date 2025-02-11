<script>
	// Importing the Tailwind CSS file for global styling
	import '../app.css';

	// Importing necessary modules for login and authentication
	import { onMount } from 'svelte'; // Lifecycle function to execute code when the component is mounted
	import { auth } from '$lib/firebase.client'; // Firebase authentication instance
	import { authStore } from '../stores/authStore'; // Svelte store to manage authentication state
	import { browser } from '$app/environment'; // To check if the code is running in the browser

	// Executes when the component is first mounted
	onMount(() => {
		// Listener for Firebase authentication state changes
		const unsubscribe = auth.onAuthStateChanged((user) => {
			console.log(user); // Log the user object for debugging

			// Update the authentication store with the current user and loading state
			authStore.update((curr) => {
				return { ...curr, isLoading: false, currentUser: user };
			});

			// Redirect to the root path ("/") if no user is logged in and not already on root
			if (
				browser && // Ensure the code runs only in the browser
				!$authStore?.currentUser && // Check if there is no logged-in user
				!$authStore.isLoading && // Ensure loading is complete
				window.location.pathname !== '/' // Check if the user is not on the root path
			) {
				window.location.href = '/'; // Redirect the user to the root path
			}
		});

		// Clean up the listener when the component is destroyed
		return unsubscribe;
	});
</script>

<!-- Slot to allow child components or content to be inserted -->
<slot></slot>
