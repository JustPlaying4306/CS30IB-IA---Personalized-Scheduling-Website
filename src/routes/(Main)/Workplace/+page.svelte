<script>
	// Importing the Button component from Flowbite-Svelte for UI styling and interaction
	import { Button } from "flowbite-svelte";

	// Importing Firebase configuration and Firestore database instance
	import { firebaseConfig } from "$lib/firebase.client";
	import { db } from "$lib/firebase.client";

	// Importing Firestore functions for database operations
	import {
		collection,
		onSnapshot,
		Query,
		QuerySnapshot,
		updateDoc,
		doc
	} from "firebase/firestore";

	// Reference to the specific document "Workplace" in the "Workplace" collection
	const docRef = doc(db, "Workplace", "Workplace");

	// Object to store workplace data fetched from Firestore
	let workplace = {};

	// Real-time listener for changes in the "Workplace" document
	const unsubscribe = onSnapshot(docRef, (docSnap) => {
		const fbWorkplace = docSnap.data(); // Fetch the document data
		workplace = { ...fbWorkplace }; // Update the workplace object
		console.log(workplace); // Log the workplace data for debugging
	});

	// Variables to store selected start and end times
	let timeStart = '';
	let timeEnd = '';

	// Arrays for generating time options (hours, minutes, periods)
	const hours = Array.from({ length: 12 }, (_, i) => (i === 0 ? 12 : i)); // Hours from 1 to 12
	const minutes = ['00', '30']; // Minutes in 30-minute intervals
	const periods = ['AM', 'PM']; // AM/PM periods

	// State variable to toggle the edit form
	let edit = false;

	// Object to store updated workplace details
	let newWorkplace = {
		name: workplace.Workplace?.name, // Initial name value from workplace
		notes: workplace.Workplace?.notes, // Initial notes value from workplace
		time: `${timeStart} to ${timeEnd}` // Initial time range
	};

	// Reactive statement: Update `newWorkplace` when `workplace` changes
	$: if (workplace.Workplace) {
		newWorkplace = {
			name: workplace.Workplace?.name || '',
			notes: workplace.Workplace?.notes || '',
			time: workplace.Workplace?.time || '',
		};

		// Pre-fill timeStart and timeEnd if they exist in the stored time
		const [start, end] = workplace.Workplace.time?.split(" to ") || ["", ""];
		timeStart = start;
		timeEnd = end;
	}

	// Reactive statement to update the time range in `newWorkplace` dynamically
	$: newWorkplace.time = `${timeStart} to ${timeEnd}`;

	// Function to update the Firestore document with new workplace data
	const updateWorkplace = async () => {
		// Update the "Workplace" document with the new details
		await updateDoc(docRef, {
			Workplace: {
				name: String(newWorkplace.name),
				notes: String(newWorkplace.notes),
				time: String(newWorkplace.time)
			}
		});

		console.log(workplace); // Log the updated workplace data for debugging
		edit = false; // Close the edit form after submitting
	};
</script>

<main>
	<!-- Display the current workplace information -->
	<h1>{workplace.Workplace?.name} Information</h1>
	<p class = "Hours">Hours Open = {workplace.Workplace?.time}</p>

    <div class = "square outline">
        <p class = "label"> Notes: </p>
        <p>{workplace.Workplace?.notes}</p>
    </div>
	
	<!-- Button to open the edit form -->
	<Button on:click={() => (edit = true)}>Edit</Button>

	{#if edit}
		<!-- Form for editing workplace details -->
		<form class = "form">
			<!-- Input for workplace name -->
			<input bind:value={newWorkplace.name} type="text" placeholder="Workplace Name" />

			<!-- Textarea for workplace notes -->
			<textarea bind:value={newWorkplace.notes} type="text" placeholder="Notes for Workplace" maxlength="100"></textarea>

			<p>Hours Open</p>

			<!-- Dropdown to select the starting time -->
			<div>
				<select bind:value="{timeStart}">
					{#each periods as period}
						{#each hours as hour}
							{#each minutes as minute}
								<option value="{hour}:{minute} {period}">
									{hour}:{minute} {period}
								</option>
							{/each}
						{/each}
					{/each}
				</select>
			</div>

			<p>to</p>

			<!-- Dropdown to select the ending time -->
			<div>
				<select bind:value="{timeEnd}">
					{#each periods as period}
						{#each hours as hour}
							{#each minutes as minute}
								<option value="{hour}:{minute} {period}">
									{hour}:{minute} {period}
								</option>
							{/each}
						{/each}
					{/each}
				</select>
			</div>
		</form>
		
		<!-- Button to submit the updated workplace data -->
		<Button on:click={updateWorkplace}>Submit Changes</Button>
		<Button on:click = {() => edit = false} color = "white" class = "border border-black">Cancel</Button>
	{/if}
</main>

<style>
	/* Styling for the main heading */
	h1 {
        display: grid;
        place-content: center;
		font-size: 5dvh;
		font-weight: bold;
		padding-bottom: 2dvh;
        text-decoration: underline;
	}

    .Hours{
        font-size: 3dvh;
    }

    .square{
        display: flex;
        flex-direction: column;
        border-radius: 30px;
        gap: 3px;
        height: 75dvh;
        width: 50%;
        padding: 3dvh;
        background-color: #CBCBCB
            
    }

    .label{
        font-weight: bold;
        text-decoration: underline;
        text-align: center;
    }

	/* Padding for the main content */
	main {
		display: flex;
        flex-direction: column;
        gap: 30px;
        padding: 3dvh;
	}

    .form{
        display: flex;
        flex-direction: column;
        width: 50%;

    }
</style>
