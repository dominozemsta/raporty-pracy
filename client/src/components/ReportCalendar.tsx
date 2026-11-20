import dayjs from 'dayjs';
import { Paper, Indicator, Center } from '@mantine/core';
import { Calendar } from '@mantine/dates';

interface ReportCalendarProps {
    selectedDate: string;
    reportDates: string[];
    onSelectDate: (date: string) => void;
    onMonthChange: (yearMonth: string) => void;
}

export function ReportCalendar({
    selectedDate,
    reportDates,
    onSelectDate,
    onMonthChange,
}: ReportCalendarProps) {
    return (
    <Paper withBorder p="md" radius="md">
      <Center>
        <Calendar
          // Triggered when user navigates between months or picks a month/year
          onDateChange={(date: Date | string) => {
            onMonthChange(dayjs(date).format('YYYY-MM'));
          }}
          // Highlights the active day and handles day selection clicks
          getDayProps={(date: Date | string) => {
            const dateStr = dayjs(date).format('YYYY-MM-DD');
            return {
              selected: dateStr === selectedDate,
              onClick: () => onSelectDate(dateStr),
            };
          }}
          // Renders a green dot indicator on days that already have a saved report
          renderDay={(date: Date | string) => {
            const dateStr = dayjs(date).format('YYYY-MM-DD');
            const dayNumber = dayjs(date).date();
            const hasReport = reportDates.includes(dateStr);

            return (
              <Indicator size={6} color="gren" offset={-2} disabled={!hasReport}>
                <div>{dayNumber}</div>
              </Indicator>
            );
          }}
        />
      </Center>
    </Paper>
  );
}