import { Table, TextInput, ActionIcon } from '@mantine/core';
import { TimeInput } from '@mantine/dates';
import type { UseFormReturnType } from '@mantine/form';
import { IconTrash, IconClock } from '@tabler/icons-react';
import type { ReportFromValues } from '../types';

interface TasksTableProps {
    form: UseFormReturnType<ReportFromValues>;
}

export function TasksTable({ form }: TasksTableProps) {
    const rows = form.values.tasks.map((_, index) => (
        <Table.Tr key={index}>
            <Table.Td>
                <TextInput 
                    placeholder="Task name..."
                    required
                    {...form.getInputProps(`tasks.${index}.title`)}
                />
            </Table.Td>
            <Table.Td w={145}>
                <TimeInput 
                    leftSection={<IconClock size={16} stroke={1.5} />}
                    {...form.getInputProps(`tasks.${index}.end_time`)}
                />
            </Table.Td>
            <Table.Td w={145}>
                <TimeInput 
                    leftSection={<IconClock size={16} stroke={1.5} />}
                    {...form.getInputProps(`tasks.${index}.end_time`)}
                />
            </Table.Td>
            <Table.Td w={60} ta="center">
                <ActionIcon
                    variant="subtle"
                    color="red"
                    title="Delete row"
                    onClick={() => form.removeListItem('tasks', index)}
                >
                    <IconTrash size={16} stroke={1.5} />
                </ActionIcon>
            </Table.Td>
        </Table.Tr>
    ));

    return (
        <Table withTableBorder striped highlightOnHover>
            <Table.Thead>
                <Table.Tr>
                    <Table.Th>Task</Table.Th>
                    <Table.Th>Start Time</Table.Th>
                    <Table.Th>End Time</Table.Th>
                    <Table.Th ta="center">Actions</Table.Th>
                </Table.Tr>
            </Table.Thead>
            <Table.Tbody>{rows}</Table.Tbody>
        </Table>
    );
}