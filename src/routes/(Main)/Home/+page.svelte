<script>
  import { Button } from 'flowbite-svelte';
  import { onMount } from 'svelte';
  import { db } from "$lib/firebase.client";
  import {
      collection,
      onSnapshot,
      doc,
      query,
      orderBy,
      getDocs,
      where,
      getDoc,
      setDoc,
      updateDoc,
	  deleteDoc

  } from "firebase/firestore";

  const docRefWorkplace = doc(db, "Workplace", "Workplace");
  const colRefCategories = collection(db, "Categories");
  const colRefSchedules = collection(db, "Schedules");

  // Order categories by name (important!)
  const q = query(colRefCategories, orderBy("name")); // Create a query

  let workplace = {};
  let categories = []; // Initialize as an empty array
  let schedule = [];
  let categoriesName = [];


  function generateTimeSlots(workplaceTime, categories) {
    const [startTimeStr, endTimeStr] = workplaceTime?.split(" to ") || ["", ""];

    const convertToMinutes = (timeStr) => {
        let [time, modifier] = timeStr.split(" ");
        let [hours, minutes] = time.split(":").map(Number);

        if (modifier === "PM" && hours !== 12) hours += 12;
        if (modifier === "AM" && hours === 12) hours = 0; // Midnight case

        return (hours * 60) + minutes;
    };

    const timeStart = convertToMinutes(startTimeStr);
    const timeEnd = convertToMinutes(endTimeStr);

    const slotDuration = 30; // 30-minute increments
    const slots = [];

    for (let i = timeStart; i <= timeEnd; i += slotDuration) {
        let hours = Math.floor(i / 60);
        let minutes = i % 60;
        let displayHours = hours % 12 || 12; // Convert 0 to 12
        let modifier = hours < 12 ? "AM" : "PM";

        let timeString = `${displayHours}:${String(minutes).padStart(2, '0')} ${modifier}`;

        let slot = { time: timeString };

        // Initialize each category with an empty string
        categories.forEach(category => {
            slot[category.name] = "";
        });

        slots.push(slot);
    }

    return slots;
}


$: if (selectedDate) {
        (async () => {
            const scheduleRef = doc(db, 'Schedules', `date-${selectedDate}`);
            const docSnap = await getDoc(scheduleRef);

            if (docSnap.exists()) {
                schedule = docSnap.data().Schedule || [];
            } else {
                const timeSlots = generateTimeSlots(workplace.Workplace?.time, categories);
                await setDoc(scheduleRef, { date: selectedDate, Schedule: timeSlots });
                schedule = timeSlots;
            }
        })();
    }

    $: if (workplace.Workplace?.time && selectedDate) {
    (async () => {
        console.log("Workplace time changed! Resetting schedule...");
        
        // Reference to the schedule document
        const scheduleRef = doc(db, "Schedules", `date-${selectedDate}`);

        // Generate a new empty schedule
        const newSchedule = generateTimeSlots(workplace.Workplace?.time, categories);

        try {
            // Overwrite the existing schedule with the new empty one
            await setDoc(scheduleRef, { date: selectedDate, Schedule: newSchedule });

            // Update the local schedule state
            schedule = newSchedule;

            console.log("Schedule reset successfully!");
        } catch (error) {
            console.error("Error resetting schedule:", error);
        }
    })();
}


    const updateSchedule = async () => {
        if (!selectedDate || schedule.length === 0) {
            console.error("No schedule data to save.");
            return;
        }

        // Create a *new* array to trigger reactivity
        let updatedSchedule = schedule.map(slot => ({ ...slot })); // Deep copy

        shadedCells.forEach(cellId => {
            const [date, timeSlot, categoryId] = cellId.split("-");
            if (date !== selectedDate) return;

            const category = categories.find(c => c.id === categoryId);
            if (!category) {
                console.warn("⚠️ Category not found for ID:", categoryId);
                return;
            }

            const slotIndex = updatedSchedule.findIndex(slot => slot.time === timeSlot);
            if (slotIndex === -1) {
                console.error("Time slot not found in schedule:", timeSlot);
                return;
            }

            console.log("Updating:", { timeSlot, category: category.name, employee: selectedEmployee?.name });

            // Update the *new* schedule array
            updatedSchedule[slotIndex][category.name] = selectedEmployee ? selectedEmployee.name : "";
        });

        try {
            const scheduleRef = doc(db, "Schedules", `date-${selectedDate}`);
            await setDoc(scheduleRef, { Schedule: updatedSchedule });
            schedule = updatedSchedule; // Assign the *new* array!
            console.log("Schedule updated successfully!", updatedSchedule);
        } catch (error) {
            console.error("Error updating schedule:", error);
        }

        reset ()
    };

  // Real-time listener for changes in "Workplace" document AND "Categories" collection
  const unsubscribe = onSnapshot(docRefWorkplace, (docSnap) => { // Callback for docRefWorkplace
      if (docSnap.exists()) {
          workplace = { ...docSnap.data() };
          console.log(workplace);
      }
  });

  const unsubscribeCategories = onSnapshot(q, (querySnapshot) => { // Correct callback for colRefCategories
      let fbCategories = [];
      querySnapshot.forEach((doc) => { // Use querySnapshot here
          let category = { ...doc.data(), id: doc.id };
          fbCategories.push(category); // Append, don't prepend
      });

      categories = fbCategories;
      console.log(categories);
  });

  let selectedEmployee = null;
  let currentDate = new Date(); // Tracks the current month/year
  let selectedDate = ''; // Tracks the currently selected date
  let showSchedule = false; // Toggles the schedule table visibility
  let isMouseDown = false; // Tracks whether the mouse is held down

  // Reactive calendar grid
  $: calendarGrid = renderCalendar(currentDate);

  function renderCalendar(date) {
      const year = date.getFullYear();
      const month = date.getMonth();
      const firstDayOfMonth = new Date(year, month, 1);
      const lastDayOfMonth = new Date(year, month + 1, 0);
      const daysInMonth = lastDayOfMonth.getDate();
      const startDay = firstDayOfMonth.getDay();

      const grid = [];
      // Add empty cells for days before the first day of the month
      for (let i = 0; i < startDay; i++) {
          grid.push({ day: '', date: null });
      }

      // Add days of the month
      for (let day = 1; day <= daysInMonth; day++) {
          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          grid.push({ day, date: dateStr });
      }
      return grid;
  }

  // Navigate to the previous month
  function prevMonth() {
      currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
  }

  // Navigate to the next month
  function nextMonth() {
      currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
  }

  let timeStart = '';
  let timeEnd = '';

  $: timeSlots = (() => {
      const [startTimeStr, endTimeStr] = workplace.Workplace?.time.split(" to ") || ["", ""];

      const convertToMinutes = (timeStr) => {
          let [time, modifier] = timeStr.split(" ");
          let [hours, minutes] = time.split(":").map(Number);

          if (modifier === "PM" && hours !== 12) hours += 12;
          if (modifier === "AM" && hours === 12) hours = 0; // Midnight case

          return (hours * 60) + minutes;
      };

      const timeStart = convertToMinutes(startTimeStr);
      const timeEnd = convertToMinutes(endTimeStr);

      if (isNaN(timeStart) || isNaN(timeEnd)) return []; // Handle invalid times

      const increment = 30; // 30-minute increments
      const slots = [];

      if (timeStart > timeEnd) {
          console.error("Start time is after end time.");
          return []; // Or handle this case differently, e.g., wrap around to the next day
      }

      for (let time = timeStart; time <= timeEnd; time += increment) {
          let hours = Math.floor(time / 60);
          let minutes = time % 60;

          // Correctly handle hours > 23 and wrap around. Also, convert back to 12-hour format.
          let displayHours = hours % 24;
          let modifier = displayHours < 12 || displayHours === 24 ? "AM" : "PM";
          displayHours = displayHours % 12 || 12; // Handle 0 (midnight) and noon (12) correctly.

          const timeString = `${displayHours}:${String(minutes).padStart(2, '0')} ${modifier}`; // Pad only minutes
          slots.push(timeString);
      }

      return slots;
  })();


  let disabledEmployees = new Set(); // Keep track of disabled employees
  let selectedCategoryId = null;

  const selectEmployee = (employee, categoryId) => {
      if (selectedEmployee) {
          // Re-enable the previously selected employee
          disabledEmployees.delete(selectedEmployee.name);
      }
      // Disable the currently selected employee
      disabledEmployees.add(employee.name);
      selectedEmployee = employee;
      selectedCategoryId = categoryId;
      disabledEmployees = new Set(disabledEmployees); // Force reactivity
      console.log(disabledEmployees);
      return true;
  };

  let shadedCells = new Set();
    $: shadedCellsArray = Array.from(shadedCells); // Reactive array for class binding

    function getCellId(timeSlot, categoryId) {
        return `${selectedDate}-${timeSlot}-${categoryId}`;
    }

    function handleMouseDown(timeSlot, categoryId) {
        if (categoryId === selectedCategoryId && selectedEmployee) {
            isMouseDown = true;
            shadedCells.add(getCellId(timeSlot, categoryId));
            shadedCells = shadedCells; // Force reactivity for Set
            updateScheduleEntry(timeSlot, categoryId);
        }
    }

    function handleMouseEnter(timeSlot, categoryId) {
        if (isMouseDown && categoryId === selectedCategoryId && selectedEmployee) {
            shadedCells.add(getCellId(timeSlot, categoryId));
            shadedCells = shadedCells; // Force reactivity for Set
            updateScheduleEntry(timeSlot, categoryId);
        }
    }

    function updateScheduleEntry(timeSlot, categoryId) {
        const slotIndex = schedule.findIndex(slot => slot.time === timeSlot);
        if (slotIndex !== -1) {
            const category = categories.find(c => c.id === categoryId);
            if (category) {
                schedule = schedule.map((slot, index) => {
                    if (index === slotIndex) {
                        return { ...slot, [category.name]: selectedEmployee.name };
                    }
                    return slot;
                });
            }
        }
    }

    const reset = () => {
      edit = false;
      shadedCellsArray = []

    }

    function handleMouseUp() {
        isMouseDown = false;
    }


    async function clearSetSchedule(date) {
        try {
            const scheduleRef = doc(db, "Schedules", `date-${date}`);
            await deleteDoc(scheduleRef);
            console.log(`Schedule for ${date} deleted successfully.`);
            shadedCellsArray = []

            const timeSlots = generateTimeSlots(workplace.Workplace?.time, categories);
                await setDoc(scheduleRef, { date: selectedDate, Schedule: timeSlots });
                schedule = timeSlots;
        } catch (error) {
            console.error("Error deleting schedule:", error);
        }
    }
    
  

  let edit = false;

  onMount(() => {
      // Return unsubscribe functions to prevent memory leaks
      return () => {
          unsubscribe();
          unsubscribeCategories();
      };
  });

  // Prevent text selection while dragging
  function handleSelectStart(event) {
      if (isMouseDown) {
          event.preventDefault();
      }
  }
</script>

<main>
  {#if edit}
    <div class="sidebar">
      <ol class="categories">
        {#each categories as category}
          <li>
            <strong class="category">{category.name}</strong>
            <ul>
              {#each category.employees as employee}
                <li class="Button">
                  <Button
                    on:click={() => selectEmployee(employee, category.id)}
                    disabled={disabledEmployees.has(employee.name)} >
                    {employee.name} - {employee.availability}
                  </Button>
                </li>
              {/each}
            </ul>
          </li>
        {/each}
      </ol>
    </div>
  {/if}

  <div class="content">
    <div class="calendar-container">
      <h1>Schedule Calendar</h1>
      <div class="calendar-header">
        <button on:click={prevMonth}>← Back   </button>
        <h2>{currentDate.toLocaleString('default', { month: 'long' })} {currentDate.getFullYear()}</h2>
        <button on:click={nextMonth}>Next →</button>
      </div>
      <div class="calendar-grid">
        {#each calendarGrid as cell}
          <button
            class="calendar-cell"
            class:selected={cell.date === selectedDate}
            on:click={() => {
              selectedDate = cell.date;
              showSchedule = true;
            }}
          >
            {cell.day}
          </button>
        {/each}
      </div>
    </div>

    {#if showSchedule}
      <div class="schedule-container">
        <h2 class="date">{selectedDate} Schedule</h2>
        <table>
          <thead>
            <tr>
              <th>Time</th>
              {#each categories as category}
                <th>{category.name}</th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each schedule as slot}
              <tr>
                <td>{slot.time}</td>
                {#each categories as category}

                {#if edit}
  <td
    class:shaded={shadedCellsArray.includes(getCellId(slot.time, category.id))}
    on:mousedown={() => handleMouseDown(slot.time, category.id)}
    on:mouseenter={() => handleMouseEnter(slot.time, category.id)}
  >
    {slot[category.name] || ""} <!-- Display assigned employee -->
  </td>
{:else}
  <td class:shaded={shadedCellsArray.includes(getCellId(slot.time, category.id))}>
    {slot[category.name] || ""} <!-- Display assigned employee -->
  </td>
{/if}

                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
        {#if edit}
        <div class = "Buttons">
          <Button on:click={clearSetSchedule(selectedDate)}>Clear</Button>
          <Button on:click={updateSchedule}>Save Schedule</Button>
        </div>
        {/if}
      </div>
    {/if}

    <label class="inline-flex items-center cursor-pointer">
      <input type="checkbox" bind:checked={edit} class="sr-only peer">
      <div class="relative w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-600"></div>
      <span class="ms-3 text-sm font-medium text-gray-900"> Edit Schedule </span>
    </label>
  </div>
</main>

<style>
  main {
    position: relative; /* Ensure the sidebar is positioned relative to the main container */
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 20px;
    background-color: #f4f4f4;
    font-family: Arial, sans-serif;
    min-height: 100vh;
  }

  .sidebar {
    position: absolute; /* Position the sidebar absolutely */
    top: 20px; /* Align with the top of the main container */
    left: 20px; /* Position on the left side */
    width: 225px;
    background: white;
    padding: 20px;
    border-radius: 12px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    z-index: 10; /* Ensure the sidebar is above other content */
  }

  .Button {
    display: flex;
    flex-direction: column;
    padding-top: 1dvh;
  }

  .categories {
    display:flex;
    flex-direction: column;
    gap: 10px;
  }

  .content {
    width: 100%;
    max-width: 800px;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .calendar-container {
    background: white;
    padding: 20px;
    border-radius: 12px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    width: 400px;
    text-align: center;
    margin-bottom: 20px;
  }

  .calendar-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    font-size: 1.2em;
    color: #333;
  }

  .calendar-header button {
    font-size: 0.9em;
    background: none;
    border: none;
    cursor: pointer;
    color: #333;
    padding: 5px 10px;
    border-radius: 6px;
    transition: background 0.2s ease;
  }

  .calendar-header button:hover {
    background: #f8f8f8;
  }

  .calendar-grid {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 5px;
  }

  .calendar-cell {
    padding: 10px;
    border: 1px solid #e0e0e0;
    cursor: pointer;
    background: none;
    border: none;
    font: inherit;
    text-align: center;
    width: 100%;
    font-size: 1em;
    border-radius: 6px;
    transition: all 0.2s ease;
    color: #333;
  }

  .calendar-cell:hover {
    background: #f8f8f8;
    transform: scale(1.05);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }

  .calendar-cell.selected {
    background: coral;
    color: white;
    font-weight: bold;
    box-shadow: 0 2px 8px rgba(255, 127, 80, 0.3);
  }

  .schedule-container {
    margin-top: 20px;
    width: 100%;
    max-width: 600px;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    background-color: white;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    border-radius: 12px;
    overflow: hidden;
  }

  th, td {
    border: 1px solid #e0e0e0;
    padding: 10px;
    text-align: center;
    font-size: 1em;
  }

  th {
    background-color: coral;
    color: white;
    font-weight: bold;
  }

  td {
    cursor: pointer;
    transition: background 0.2s ease;
  }

  td:hover {
    background: #f8f8f8;
  }

  td.shaded {
    background-color: #f0f0f0;
    color: #999;
  }

  .Buttons{
    display: flex;
    flex-direction: row;
    padding-top: 1.5dvh;
    gap: 12px;


    
  }

  .inline-flex {
    margin-top: 20px;
  }
</style>

<svelte:window on:mouseup={handleMouseUp} on:selectstart={handleSelectStart} />