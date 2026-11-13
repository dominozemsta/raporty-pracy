const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];


export class Calendar {
    constructor({ containerId, titleId, onDateSelect, onMonthChange }) {
    this.daysContainer = document.getElementById(containerId);
    this.titleElement = document.getElementById(titleId);
    this.onDateSelect = onDateSelect;
    this.onMonthChange = onMonthChange;

    //current date naavigation
    this.currentDate = new Date();

    // picked day in "YYYY-MM-DD" format
    this.selectedDate = new Date().toISOString().split('T')[0];

    // Set that stores dates with reports
    this.reportDates = new Set();
    }

    //updating date list that have dots and rewrites view
    setReportDates(dates) {
        this.reportDates = new Set(dates);
        this.render();
    }

    // changes picked day without reseting month view
    setSelectedDate(date) {
        this.selectedDate = date;
        this.render();
    }
    // going to previous month
    prevMonth() {
        this.currentDate.setMonth(this.currentDate.getMonth() - 1);
        this.render();
        if (this.onMonthChange) {
            this.onMonthChange(this.getYearMonth());
        }
    }

    // going to next month
    nextMonth() {
        this.currentDate.setMonth(this.currentDate.getMonth() + 1);
        this.render();
        if (this.onMonthChange) {
            this.onMonthChange(this.getYearMonth());
        }
    }

    // returns current viewed year and mont if YYYY-MM format
    getYearMonth() {
        const year = this.currentDate.getFullYear();
        const month = String(this.currentDate.getMonth() + 1).padStart(2, '0'); // .padStart formats numbers adds "0" to days or months if it is one digit 
        return `${year}-${month}`;
    }

    //main function that builds calendar days
    render() {
        const year = this.currentDate.getFullYear();
        const month = this.currentDate.getMonth();

        //header
        this.titleElement.textContent = `${monthNames[month]} ${year}`;

        //cleaning from last render
        this.daysContainer.innerHTML = '';

        //counting week days for first day of the month
        // in JS 0 = sunday, 1 = monday ... 6 = saturday
        const firstDayIndex = new Date(year, month, 1).getDay();

        //conversion
        const startDayOffset = firstDayIndex === 0 ? 6 : firstDayIndex - 1;

        //picking numbers od days in current and previous month
        // day '0' as param returns las day od previous month 
        const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
        const totalDaysInPrevMonth = new Date(year, month, 0).getDate();

        // generating gray days from previous month
        for (let i = startDayOffset; i > 0; i--) {
            const cell = document.createElement('div');
            cell.className = 'day-cell other month';
            cell.textContent = totalDaysInPrevMonth - i + 1;
            this.daysContainer.appendChild(cell);
        }

        // generating all days from current month
        for (let day = 1; day <= totalDaysInMonth; day++) {
            const cell = document.createElement('div');
            cell.className = 'day-cell';
            cell.textContent = day;

            //building full date YYYY-MM-DD
            const monthStr = String(month + 1).padStart(2, '0');
            const dayStr = String(day).padStart(2, '0');
            const dateString = `${year}-${monthStr}-${dayStr}`;

            // if cell equals checed day adding blue background
            if (dateString === this.selectedDate) {
                cell.classList.add('selected');
            }

            // if for date there is report in db adding dot by CSS
            if (this.reportDates.has(dateString)) {
                cell.classList.add('has-report');
            }

            //handling a click on a specific day
            cell.addEventListener('click', () => {
                this.selectedDate = dateString;
                this.render(); // rewrites to change blue checks
                if (this.onDateSelect) {
                    this.onDateSelect(dateString);
                }
            });

            this.daysContainer.appendChild(cell);
        }

        //  filling in the rest cells next month days it prevent uneven cells position
        const totalRenderedCells = startDayOffset + totalDaysInMonth;
        const remainingTrailingDays = (7 - (totalRenderedCells % 7)) % 7;

        for (let j = 1; j <= remainingTrailingDays; j++) {
            const cell = document.createElement('div');
            cell.className = 'day-cell other-month';
            cell.textContent = j;
            this.daysContainer.appendChild(cell);
        }
    }
}
