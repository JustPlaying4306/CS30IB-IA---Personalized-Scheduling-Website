<script>
    import { Button } from 'flowbite-svelte';
    import { firebaseConfig } from '$lib/firebase.client';
    import { db } from '$lib/firebase.client';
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
        arrayRemove
    } from 'firebase/firestore';

    const colRef = collection(db, "Categories");

    let categories = [];
    let employeeNew = false;
    let categoryNew = false;
    let employee = { name: '', category: '', availability: '', notes: '' };
    let category = { name: '', employees: [] };

    // Track the selected employee
    let selectedEmployee = null;

    // Real-time listener for categories
    const unsubscribe = onSnapshot(colRef, (QuerySnapshot) => {
        let fbCategories = [];
        QuerySnapshot.forEach((doc) => {
            let category = { ...doc.data(), id: doc.id };
            fbCategories = [category, ...fbCategories];
        });
        categories = fbCategories;
    });

    $: disabled = (employee.name === '' || employee.category === '' || employee.availability === '') &&
    (category.name === '');

    const newEmployee = () => {
        let newEmployeeInformation = {
            name: employee.name,
            category: employee.category,
            availability: employee.availability,
            notes: employee.notes,
        };
        sortEmployee(newEmployeeInformation);
        employee = { name: '', category: '', availability: '', notes: '' };
        employeeNew = false;
    };

    const sortEmployee = async (newEmployeeInformation) => {
        const colRef = collection(db, "Categories");
        const q = query(colRef, where("name", "==", newEmployeeInformation.category));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
            const categoryDoc = querySnapshot.docs[0];
            const categoryID = categoryDoc.id;
            const categoryRef = doc(db, "Categories", categoryID);
            await updateDoc(categoryRef, {
                employees: arrayUnion({
                    name: String(newEmployeeInformation.name),
                    availability: String(newEmployeeInformation.availability),
                    notes: String(newEmployeeInformation.notes),
                    category: String(newEmployeeInformation.category)
                }),
            });
            console.log("Employee added successfully to the category:", employee.category);
        } else {
            console.log("Category not found:", employee.category);
        }
    };

    const newEmployeeCategory = async () => {
        const docRef = await addDoc(collection(db, "Categories"), {
            name: category.name,
            employees: [],
        });
        console.log(categories);
        category.name = '';
        categoryNew = false;
    };

    // Function to handle employee selection
    const selectEmployee = (employee) => {
        selectedEmployee = employee; // Set the selected employee
    };

    async function deleteEmployee(employee) {
    try {
        // Reference the "Categories" collection and find the matching category
        const colRef = collection(db, "Categories");
        const q = query(colRef, where("name", "==", employee.category));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
            const categoryDoc = querySnapshot.docs[0];
            const categoryID = categoryDoc.id;
            const categoryRef = doc(db, "Categories", categoryID);

            // Remove the employee object from the array
            await updateDoc(categoryRef, {
                employees: arrayRemove({
                    name: String(employee.name),
                    availability: String(employee.availability),
                    notes: String(employee.notes),
                    category: String(employee.category)
                }),
            });

            console.log(` Employee "${employee.name}" removed from category "${employee.category}".`);

            selectedEmployee = null;
        } else {
            console.log(` Category "${employee.category}" not found.`);
        }
    } catch (error) {
        console.error(" Error removing employee:", error);
    }
}

async function deleteCategory (category) {
    try{







    }catch{







    }
}

</script>

<main>
    <div class="container">
        <!-- Left side: Categories and Employees -->
        <div class="categories-container">
            <ol class="categories">
                {#each categories as category}
                    <li>
                        <strong class="category">{category.name}</strong>
                        <ul>
                            {#each category.employees as employee}
                                <li class="Button">
                                    <!-- Button to select an employee -->
                                    <Button on:click={() => selectEmployee(employee)}>
                                        {employee.name} - {employee.availability}
                                    </Button>
                                </li>
                            {/each}
                        </ul>
                    </li>
                {/each}
            </ol>

            <div class="edit">
                <Button on:click={() => (employeeNew = true, categoryNew = false)}>New Employee</Button>
                <Button on:click={() => (categoryNew = true, employeeNew = false)}>New Employee Category</Button>
            </div>

            <!-- Forms for adding new employees or categories -->
            {#if employeeNew}
                <form class="employeeNew">
                    <input type="text" bind:value={employee.name} placeholder="New Employee Name" />
                    <select bind:value={employee.category}>
                        <option value="" disabled selected>Select Category</option>
                        {#each categories as item}
                            <option>{item.name}</option>
                        {/each}
                    </select>
                    <select bind:value={employee.availability}>
                        <option value="" disabled selected>Select Availability</option>
                        <option>Full Time</option>
                        <option>Part Time</option>
                    </select>
                    <textarea placeholder="Employee Notes" bind:value={employee.notes} maxlength="50"></textarea>
                    <Button on:click={newEmployee} {disabled}>Register</Button>
                    <Button on:click={() => employeeNew = false} color="white" class="border border-black">Cancel</Button>
                </form>
            {/if}

            {#if categoryNew}
                <form>
                    <input type="text" bind:value={category.name} placeholder="New Employee Category" />
                    <Button on:click={newEmployeeCategory} {disabled}>Register</Button>
                    <Button on:click={() => categoryNew = false} color="white" class="border border-black">Cancel</Button>
                </form>
            {/if}
        </div>

        <!-- Right side: Selected Employee Information -->

        {#if selectedEmployee}
        <div class="employee-info">
                <h3>{selectedEmployee.name}</h3>
                <p>Availability: {selectedEmployee.availability}</p>
                <p>Notes: {selectedEmployee.notes}</p>
                <Button on:click={() => selectedEmployee = false} color="white" class = "border border-black"> Cancel </Button>
                <Button on:click={() => deleteEmployee(selectedEmployee)}>Delete Employee</Button>
        </div>

        {/if}
    </div>
</main>

<style>
    /* Main container layout */
    main {
        padding: 3dvh;
        display: flex;
        flex-direction: column;
    }

    .container {
        display: flex;
        gap: 20px;
    }

    .categories-container {
        flex: 1;
    }

    .employee-info {
        flex: 1;
        padding: 20px;
        border-left: 1px solid #ddd;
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