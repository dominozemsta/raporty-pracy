import { useRef } from 'react';
import {
  Group,
  Title,
  Button,
  FileButton,
  Burger,
  ThemeIcon,
} from '@mantine/core';
import { modals } from '@mantine/modals';
import {
  IconDownload,
  IconUpload,
  IconCalendarStats,
} from '@tabler/icons-react';

interface HeaderBarProps {
  opened: boolean;
  onToggleNavbar: () => void;
  onImportBackup: (file: File) => Promise<void>;
}

export function HeaderBar({
  opened,
  onToggleNavbar,
  onImportBackup,
}: HeaderBarProps) {
  // Ref used to clear the hidden file input after selecting a JSON file
  const resetRef = useRef<() => void>(null);

  const handleFileSelect = (file: File | null) => {
    if (!file) return;

    // Ask for confirmation before overwriting the SQLite database
    modals.openConfirmModal({
      title: 'Import Backup',
      children:
        'Are you sure you want to restore this backup? Current database records will be overwritten.',
      labels: { confirm: 'Import', cancel: 'Cancel' },
      confirmProps: { color: 'blue' },
      onConfirm: async () => {
        try {
          await onImportBackup(file);
        } finally {
          // Reset file input so the same file can be selected again if needed
          resetRef.current?.();
        }
      },
      onCancel: () => {
        resetRef.current?.();
      },
    });
  };

  return (
    <Group h="100%" px="md" justify="space-between">
      <Group gap="sm">
        {/* Mobile burger button to toggle the calendar sidebar */}
        <Burger
          opened={opened}
          onClick={onToggleNavbar}
          hiddenFrom="sm"
          size="sm"
        />
        <ThemeIcon size="lg" radius="md" variant="light">
          <IconCalendarStats size={20} />
        </ThemeIcon>
        <Title order={1} size="h3">
          Work Reports
        </Title>
      </Group>

      <Group gap="sm">
        {/*Direct download link to the backend JSON export endpoint*/}
        <Button
          component="a"
          href="/api/backup/export"
          variant="light"
          leftSection={<IconDownload size={16} />}
        >
          Export JSON
        </Button>

        {/* File picker restricted to .json backup files*/} 
        <FileButton resetRef={resetRef} onChange={handleFileSelect} accept=".json">
          {(props) => (
            <Button
              {...props}
              variant="default"
              leftSection={<IconUpload size={16} />}
            >
              Import JSON
            </Button>
          )}
        </FileButton>
      </Group>
    </Group>
  );
}