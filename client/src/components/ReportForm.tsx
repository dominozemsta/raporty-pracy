import { useEffect, useState } from 'react';
import {
  Paper,
  Title,
  Textarea,
  Group,
  Button,
  Stack,
  Text,
} from '@mantine/core';
import { Dropzone, IMAGE_MIME_TYPE } from '@mantine/dropzone';
import { useForm } from '@mantine/form';
import { modals } from '@mantine/modals';
import {
  IconPlus,
  IconUpload,
  IconPhoto,
  IconX,
  IconDeviceFloppy,
  IconTrash,
} from '@tabler/icons-react';
import { TasksTable } from './TasksTable';
import { LinkRow } from './LinkRow';
import { ImageGallery } from './ImageGallery';
import type { Report, ReportFromValues, ReportPayload } from '../types';

interface ReportFormProps {
  selectedDate: string;
  report: Report | null;
  onSaveReport: (payload: ReportPayload) => Promise<void>;
  onDeleteReport: () => Promise<void>;
  onUploadImages: (files: File[], currentPayload: ReportPayload) => Promise<void>;
  onDeleteImage: (imageId: number) => Promise<void>;
}

const EMPTY_TASK = { title: '', start_time: '', end_time: '' };

export function ReportForm({
  selectedDate,
  report,
  onSaveReport,
  onDeleteReport,
  onUploadImages,
  onDeleteImage,
}: ReportFormProps) {
  const [uploading, setUploading] = useState(false);

  const form = useForm<ReportFromValues>({
    initialValues: {
      summary: '',
      tasks: [{ ...EMPTY_TASK }],
      links: [],
    },
  });

  // Synchronize form fields whenever the loaded day report changes
  useEffect(() => {
    if (!report) {
      form.setValues({
        summary: '',
        tasks: [{ ...EMPTY_TASK }],
        links: [],
      });
      return;
    }

    form.setValues({
      summary: report.summary || '',
      // Ensure at least one empty task row is shown if DB tasks list is empty
      tasks:
        Array.isArray(report.tasks) && report.tasks.length > 0
          ? report.tasks.map((t) => ({
              title: t.title || '',
              start_time: t.start_time || '',
              end_time: t.end_time || '',
            }))
          : [{ ...EMPTY_TASK }],
      links: Array.isArray(report.links)
        ? report.links.map((l) => ({
            label: l.label || '',
            url: l.url || '',
          }))
        : [],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [report, selectedDate]);

  // Sanitizes form values (mirrors legacy getFormData behavior)
  const buildPayload = (values: ReportFromValues): ReportPayload => ({
    date: selectedDate,
    summary: values.summary.trim(),
    tasks: values.tasks
      .map((t) => ({
        title: t.title.trim(),
        start_time: t.start_time,
        end_time: t.end_time,
      }))
      .filter((t) => t.title !== ''),
    links: values.links
      .map((l) => ({
        label: l.label.trim(),
        url: l.url.trim(),
      }))
      .filter((l) => l.url !== ''),
  });

  const handleSubmit = async (values: ReportFromValues) => {
    await onSaveReport(buildPayload(values));
  };

  const handleDropImages = async (files: File[]) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      await onUploadImages(files, buildPayload(form.values));
    } finally {
      setUploading(false);
    }
  };

  const confirmReportDelete = () => {
    modals.openConfirmModal({
      title: 'Delete Report',
      children:
        'Are you sure you want to delete this report? All associated tasks, links, and images will be removed.',
      labels: { confirm: 'Delete Report', cancel: 'Cancel' },
      confirmProps: { color: 'red' },
      onConfirm: onDeleteReport,
    });
  };

  return (
    <Paper withBorder p="md" radius="md">
      <form onSubmit={form.onSubmit(handleSubmit)}>
        <Stack gap="lg">
          <Title order={2} size="h3">
            Report for: {selectedDate}
          </Title>

          {/* Daily summary textarea */}
          <Textarea
            label="Summary"
            placeholder="Write a brief summary of your day..."
            autosize
            minRows={2}
            {...form.getInputProps('summary')}
          />

          {/* Tasks section */}
          <Stack gap="xs">
            <Group justify="space-between">
              <Title order={3} size="h4">
                Tasks & Work Time
              </Title>
              <Button
                type="button"
                variant="light"
                size="xs"
                leftSection={<IconPlus size={14} />}
                onClick={() => form.insertListItem('tasks', { ...EMPTY_TASK })}
              >
                Add Task
              </Button>
            </Group>
            <TasksTable form={form} />
          </Stack>

          {/* Links section */}
          <Stack gap="xs">
            <Group justify="space-between">
              <Title order={3} size="h4">
                Links & References
              </Title>
              <Button
                type="button"
                variant="light"
                size="xs"
                leftSection={<IconPlus size={14} />}
                onClick={() =>
                  form.insertListItem('links', { label: '', url: '' })
                }
              >
                Add Link
              </Button>
            </Group>
            {form.values.links.map((_, index) => (
              <LinkRow key={index} index={index} form={form} />
            ))}
          </Stack>

          {/* Images section using official Mantine Dropzone block */}
          <Stack gap="xs">
            <Title order={3} size="h4">
              Attachments
            </Title>
            <Dropzone
              onDrop={handleDropImages}
              accept={IMAGE_MIME_TYPE}
              loading={uploading}
            >
              <Group
                justify="center"
                gap="xl"
                mih={90}
                style={{ pointerEvents: 'none' }}
              >
                <Dropzone.Accept>
                  <IconUpload
                    size={40}
                    color="var(--mantine-color-blue-6)"
                    stroke={1.5}
                  />
                </Dropzone.Accept>
                <Dropzone.Reject>
                  <IconX
                    size={40}
                    color="var(--mantine-color-red-6)"
                    stroke={1.5}
                  />
                </Dropzone.Reject>
                <Dropzone.Idle>
                  <IconPhoto
                    size={40}
                    color="var(--mantine-color-dimmed)"
                    stroke={1.5}
                  />
                </Dropzone.Idle>

                <div>
                  <Text size="md" inline>
                    Drag images here or click to select files
                  </Text>
                  <Text size="xs" c="dimmed" inline mt={7}>
                    Attach screenshots or photos for this day&apos;s report
                  </Text>
                </div>
              </Group>
            </Dropzone>

            <ImageGallery
              images={report?.images || []}
              onImageDelete={onDeleteImage}
            />
          </Stack>

          {/* Form actions: Save + conditional Delete button */}
          <Group mt="sm">
            <Button type="submit" leftSection={<IconDeviceFloppy size={16} />}>
              Save Report
            </Button>
            {report && (
              <Button
                type="button"
                color="red"
                variant="light"
                leftSection={<IconTrash size={16} />}
                onClick={confirmReportDelete}
              >
                Delete Report
              </Button>
            )}
          </Group>
        </Stack>
      </form>
    </Paper>
  );
}