<script>
	import { Button } from 'flowbite-svelte';
    import { onMount } from 'svelte';
  
    let currentDate = new Date(); // Tracks the current month/year
    let events = {}; // Stores events by date
    let selectedDate = ''; // Tracks the currently selected date
    let eventText = ''; // Tracks the event description input
    let showSchedule = false; // Toggles the schedule table visibility
    let isMouseDown = false; // Tracks whether the mouse is held down
  
    // Reactive calendar grid
    $: calendarGrid = renderCalendar(currentDate);
  
    // Render the calendar grid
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
  
    // Show events for a specific date
    function showEventsForDate(date) {
      return events[date] || [];
    }
  
    // Add an event
    function addEvent() {
      if (!selectedDate || !eventText) {
        alert('Please fill in both fields.');
        return;
      }
  
      if (!events[selectedDate]) {
        events[selectedDate] = [];
      }
  
      events[selectedDate].push(eventText);
      eventText = ''; // Clear the input field
    }
  
    // Navigate to the previous month
    function prevMonth() {
      currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
    }
  
    // Navigate to the next month
    function nextMonth() {
      currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
    }
  
    // Generate time slots from 8:00 AM to 5:00 PM in 30-minute increments
    const timeSlots = (() => {
      const startTime = 8 * 60; // 8:00 AM in minutes
      const endTime = 17 * 60; // 5:00 PM in minutes
      const increment = 30; // 30-minute increments
      const slots = [];
  
      for (let time = startTime; time <= endTime; time += increment) {
        const hours = Math.floor(time / 60);
        const minutes = time % 60;
        const timeString = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
        slots.push(timeString);
      }
  
      return slots;
    })();
  
    // Track shaded cells
    let shadedCells = new Set();
  
    // Generate a unique cell ID
    function getCellId(timeSlot) {
      return `${selectedDate}-${timeSlot}`;
    }
  
    // Handle mouse down
    function handleMouseDown(timeSlot) {
      isMouseDown = true;
      shadedCells.add(getCellId(timeSlot));
      shadedCells = shadedCells; // Force reactivity
    }
  
    // Handle mouse enter
    function handleMouseEnter(timeSlot) {
      if (isMouseDown) {
        shadedCells.add(getCellId(timeSlot));
        shadedCells = shadedCells; // Force reactivity
      }
    }
  
    // Handle mouse up
    function handleMouseUp() {
      isMouseDown = false;
    }
  
    // Prevent text selection while dragging
    function handleSelectStart(event) {
      if (isMouseDown) {
        event.preventDefault();
      }
    }

    function clearSetSchedule() {
    shadedCells = new Set([...shadedCells].filter(cellId => !cellId.startsWith(selectedDate)));
    shadedCells = shadedCells; // Force Svelte reactivity
    }

    let edit = false;
  </script>
  
  <main>
    <div class="calendar-container">
      <h1>Local Calendar</h1>
      <div class="calendar-header">
        <button on:click={prevMonth}>← Previous</button>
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
  
    <label class="inline-flex items-center cursor-pointer">
      <input type="checkbox" bind:checked={edit} class="sr-only peer">
      <div class="relative w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-600"></div>
      <span class="ms-3 text-sm font-medium text-gray-900"> Edit Schedule </span>
    </label>
  
    {#if showSchedule}
      <div class="schedule-container">
        <h2>{selectedDate} Schedule</h2>
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Employee 1</th>
            </tr>
          </thead>
          <tbody>
            {#each timeSlots as timeSlot}
              <tr>
                <td>{timeSlot}</td>
                <td
                  class:shaded={shadedCells.has(getCellId(timeSlot))}
                  on:mousedown={() => handleMouseDown(timeSlot)}
                  on:mouseenter={() => handleMouseEnter(timeSlot)}
                ></td>
              </tr>
            {/each}
          </tbody>
        </table>

        <Button on:click={() => clearSetSchedule (selectedDate)}> Clear </Button>
      </div>
    {/if}
  </main>
  
  <style>
    .calendar-container {
      background: white;
      padding: 20px;
      border-radius: 10px;
      box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
      width: 400px;
      text-align: center;
      margin-bottom: 20px;
    }
  
    .calendar-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
  
    .calendar-grid {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 5px;
    }
  
    .calendar-cell {
      padding: 10px;
      border: 1px solid #ddd;
      cursor: pointer;
      background: none;
      border: none;
      font: inherit;
      text-align: center;
      width: 100%;
    }
  
    .calendar-cell:hover {
      background: #f0f0f0;
    }
  
    .calendar-cell.selected {
      background: coral;
      color: white;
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
      box-shadow: 0 0 10px rgba(0, 0, 0, 0.1);
    }
  
    th, td {
      border: 1px solid #ddd;
      padding: 10px;
      text-align: center;
    }
  
    th {
      background-color: coral;
      color: white;
    }
  
    td {
      cursor: pointer;
    }
  
    td.shaded {
      background-color: #ccc;
    }
  
    main {
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 20px;
      background-color: #f4f4f4;
      font-family: Arial, sans-serif;
      min-height: 100vh;
    }
  
    .inline-flex {
      margin-top: 20px;
    }
  </style>
  
  <svelte:window on:mouseup={handleMouseUp} on:selectstart={handleSelectStart} />