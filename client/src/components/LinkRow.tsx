import { Group, TextInput, ActionIcon } from '@mantine/core';
import type { UseFormReturnType } from '@mantine/form';
import { IconTrash, IconLink } from '@tabler/icons-react'
import type { ReportFromValues } from '../types';

interface LinkRowProps {
    index: number;
    form: UseFormReturnType<ReportFromValues>;
}

export function LinkRow({ index, form }: LinkRowProps) {
    return (
        <Group gap="sm" align="center" wrap="nowrap">
            <TextInput 
            placeholder="Description / Label..."
            style={{ flex: 1}}
            {...form.getInputProps(`links.${index}.label`)}
            />
            <TextInput
            placeholder="https://..."
            leftSection={<IconLink size={16} stroke={1.5} />}
            required
            style={{ flex: 2}}
            {...form.getInputProps(`links.${index}.url`)}
            />
            <ActionIcon
            variant="subtle"
            color="red"
            title="Delete row"
            onClick={() => form.removeListItem('links', index)}
            >
                <IconTrash size={16} stroke={1.5} />
            </ActionIcon>
        </Group>
    );
}