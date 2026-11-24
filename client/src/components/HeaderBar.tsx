import { useRef } from 'react';
import {
  Group,
  Title,
  Button,
  FileButton,
  Burger,
  ThemeIcon,
  ActionIcon,
  useMantineColorScheme,
  useComputedColorScheme,
} from '@mantine/core';
import { modals } from '@mantine/modals';
import {
  IconDownload,
  IconUpload,
  IconCalendarStats,
  IconSun,
  IconMoon,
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
  const { setColorScheme } = useMantineColorScheme();
  const computedColorScheme = useComputedColorScheme('light', {
    getInitialValueInEffect: true,
  });
  // Ref used to clear the hidden file input after selecting a JSON file
  const resetRef = useRef<() => void>(null);

  const toggleColorScheme = () => {
    setColorScheme(computedColorScheme === 'light' ? 'dark' : 'light');
  };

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
        {/*Direct download link to the backend CSV export endpoint*/}
        <Button
          component="a"
          href="/api/backup/export"
          variant="light"
          leftSection={<IconDownload size={16} />}
        >
          Export CSV
        </Button>

        {/* File picker restricted to .csv backup files*/} 
        <FileButton resetRef={resetRef} onChange={handleFileSelect} accept=".csv,text/csv">
          {(props) => (
            <Button
              {...props}
              variant="default"
              leftSection={<IconUpload size={16} />}
            >
              Import CSV
            </Button>
          )}
        </FileButton>

        {/* Light / Dark mode toggle*/}
        <ActionIcon
        onClick={toggleColorScheme}
        variant="default"
        size="input-sm"
        aria-label="Toggle color scheme"
        title={
          computedColorScheme === 'dark'
          ? 'Switch to light mode'
          : 'Switch to dark mode'
        }
        >
          {computedColorScheme === 'dark' ? (
            <IconSun size={18} stroke={1.5}/>
          ) : (
            <IconMoon size={18} stroke={1.5}/>
          )}
        </ActionIcon>
      </Group>
    </Group>
  );
}