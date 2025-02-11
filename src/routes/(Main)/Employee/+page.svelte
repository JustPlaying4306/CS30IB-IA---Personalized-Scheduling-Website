<script>
    // Importing the Button component from the Flowbite-Svelte library
    import { Button } from 'flowbite-svelte';

    // Importing Firebase configuration and Firestore database instance
    import { firebaseConfig } from '$lib/firebase.client';
    import { db } from '$lib/firebase.client';

    // Importing Firestore functions for database operations
    import {
        collection,
        onSnapshot,
        query,
        doc,
        updateDoc,
        setDoc,
        deleteDoc,
        addDoc,
        where,
        getDocs,
        arrayUnion,
    } from 'firebase/firestore';

    // Reference to the "Categories" collection in the Firestore database
    const colRef = collection(db, "Categories");

    // Array to store all categories fetched from the database
    let categories = [];

    // Real-time listener to fetch and update categories whenever the database changes
    const unsubscribe = onSnapshot(colRef, (QuerySnapshot) => {
        let fbCategories = []; // Temporary array to hold the categories

        // Loop through each document in the snapshot
        QuerySnapshot.forEach((doc) => {
            let category = { ...doc.data(), id: doc.id }; // Add document data and ID
            fbCategories = [category, ...fbCategories]; // Add to the array
        });

        categories = fbCategories; // Update the categories array with the fetched data
    });

    // State variables to control forms for adding employees or categories
    let employeeNew = false; // Shows/hides the "New Employee" form
    let categoryNew = false; // Shows/hides the "New Category" form

    // Template object for a new employee
    let employee = { name: '', category: '', availability: '', notes: '' };

    // Template object for a new category
    let category = {
        name: '',
        employees: [],
    };

    $: disabled = (employee.name === '') || (employee.category === '') || (employee.availability === '')
    $: disabled = (category.name === '')

    // Function to create a new employee and sort them into the correct category
    const newEmployee = () => {
        // Create a new employee object from form inputs
        let newEmployeeInformation = {
            name: employee.name,
            category: employee.category,
            availability: employee.availability,
            notes: employee.notes,
        };

        console.log(newEmployeeInformation.notes); // Log notes for debugging

        // Call the function to sort and add the employee into the appropriate category
        sortEmployee(newEmployeeInformation);

        // Reset the employee object and close the form
        employee = { name: '', category: '', availability: '', notes: '' };
        employeeNew = false;
    };

    // Function to add a new employee to the correct category in the database
    const sortEmployee = async (newEmployeeInformation) => {
        const colRef = collection(db, "Categories"); // Reference to the "Categories" collection
        const q = query(colRef, where("name", "==", newEmployeeInformation.category)); // Query for the specific category
        const querySnapshot = await getDocs(q); // Execute the query

        if (!querySnapshot.empty) {
            // If the category exists, get its ID and reference
            const categoryDoc = querySnapshot.docs[0];
            const categoryID = categoryDoc.id;
            const categoryRef = doc(db, "Categories", categoryID);

            // Add the new employee to the "employees" array using arrayUnion
            await updateDoc(categoryRef, {
                employees: arrayUnion({
                    name: String(newEmployeeInformation.name),
                    availability: String(newEmployeeInformation.availability),
                    notes: String(newEmployeeInformation.notes),
                }),
            });

            console.log("Employee added successfully to the category:", employee.category); // Success message
        } else {
            console.log("Category not found:", employee.category); // Error message if category doesn't exist
        }
    };

    // Function to add a new category to the database
    const newEmployeeCategory = async () => {
        // Add a new document to the "Categories" collection with the category name and empty employee array
        const docRef = await addDoc(collection(db, "Categories"), {
            name: category.name,
            employees: [{ name: '', availability: '', notes: '' }],
        });

        console.log(categories); // Log the updated categories for debugging

        // Reset the category object and close the form
        category.name = '';
        categoryNew = false;
    };

    let showEmployeeInformation = false;

    //const updateEmployeeInformation = async (employee, employeeAvailability, notes) => {}
</script>

<main>
    <!-- Display all categories and their employees -->
    <ol class = "categories">
        {#each categories as category}
            <li>
                <strong class = "category">{category.name}</strong> <!-- Display the category name -->
                <ul>
                    {#each category.employees as employee}
                        <li class = "Button">
                            <Button on:click = {showEmployeeInformation = true}>{employee.name} - {employee.availability}</Button> <!-- Display employee details -->
                            {#if employee.notes} {console.log (employee.notes)} {/if} <!-- Display notes if they exist -->

                            {#if showEmployeeInformation} 
                                <h3>{employee.name}</h3>
                                <p> {employee.availability}</p>
                                <p> {employee.notes}</p>
                                <Button on:click = {showEmployeeInformation = false}> Submit </Button>
                            {/if}
                        </li>
                    {/each}
                </ul>
            </li>
        {/each}
    </ol>

    <div class = "edit">
        <!-- Button to open the "New Employee" form -->
        <Button on:click={() => (employeeNew = true, categoryNew = false )}>New Employee</Button>

        <!-- Button to open the "New Category" form -->
        <Button on:click={() => (categoryNew = true, employeeNew = false)}>New Employee Category</Button>
    </div>

    
    <!-- Form to create a new employee -->
    {#if employeeNew}
        <form class = "employeeNew">
            <input type="text" bind:value={employee.name} placeholder="New Employee Name" />

            <select bind:value={employee.category}>
                <option value="" disabled selected>Select Category</option>
                {#each categories as item}
                    <option>{item.name}</option> <!-- List available categories -->
                {/each}
            </select>

            <select bind:value={employee.availability}>
                <option value="" disabled selected>Select Availability</option>
                <option>Full Time</option>
                <option>Part Time</option>
            </select>

            <textarea placeholder="Employee Notes" bind:value={employee.notes}></textarea>

            <Button on:click={newEmployee} {disabled}>Register</Button> <!-- Submit the employee form -->
            <Button on:click= {() => employeeNew = false} color = 'white' class = "border border-black"> Cancel </Button>
        </form>
    {/if}

    <!-- Form to create a new category -->
    {#if categoryNew}
        <form>
            <input type="text" bind:value={category.name} placeholder="New Employee Category" />
            <Button on:click={newEmployeeCategory} {disabled}>Register</Button> <!-- Submit the category form -->
            <Button on:click= {() => categoryNew = false} color = 'white' class = "border border-black"> Cancel </Button>
        </form>
    {/if}
</main>

<style>
    /* Main container layout */
    main {
        padding: 3dvh;
        display: flex;
        flex-direction: column;
    }

    /* Category header styling */
    .category {
        padding-bottom: 5px;
        font-size: 4dvh;
        text-decoration: underline;
    }

    /* Categories container layout */
    .categories {
        display: flex;
        flex-direction: column;
        gap: 25px;
        padding-bottom: 3dvh;
    }

    /* Button container within a category */
    .Button {
        max-width: 25%;
        padding-bottom: 1.5dvh;
    }

    /* Edit buttons section */
    .edit {
        padding-bottom: 30px;
    }

    /* Form for adding a new employee */
    .employeeNew {
        display: flex;
        flex-direction: column;
        gap: 30px;
        width: 50%;
    }
</style>
