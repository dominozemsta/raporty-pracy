import { useState, useEffect, useCallback } from 'react';
import dayjs from 'dayjs';
import { AppShell } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { HeaderBar } from './components/HeaderBar';
import { ReportCalendar } from './components/ReportCalendar';
import { ReportForm } from './components/ReportForm';
import {
  getMonthReports,
  getDayReport,
  saveReport,
  deleteReport,
  uploadImages,
  deleteImage,
  importBackup,
} from './api';
import type { Report, ReportPayload } from './types';

export default function App() {
  // Controls mobile sidebar visibility in Mantine AppShell
  const [navbarOpened, { toggle: toggleNavbar, close: closeNavbar }] =
    useDisclosure(false);

  const [selectedDate, setSelectedDate] = useState<string>(() =>
    dayjs().format('YYYY-MM-DD')
  );
  const [yearMonth, setYearMonth] = useState<string>(() =>
    dayjs().format('YYYY-MM')
  );
  const [report, setReport] = useState<Report | null>(null);
  const [reportDates, setReportDates] = useState<string[]>([]);

  // Loads calendar dot indicators for the currently visible month
  const loadMonthDots = useCallback(async (ym: string) => {
    try {
      const dates = await getMonthReports(ym);
      setReportDates(dates);
    } catch (err) {
      console.error('Error loading month report dots:', err);
    }
  }, []);

  // Loads full report details for the selected day
  const loadReport = useCallback(async (date: string) => {
    try {
      const data = await getDayReport(date);
      setReport(data);
    } catch (err) {
      console.error('Error loading daily report:', err);
      setReport(null);
    }
  }, []);

  useEffect(() => {
    loadMonthDots(yearMonth);
  }, [yearMonth, loadMonthDots]);

  useEffect(() => {
    loadReport(selectedDate);
  }, [selectedDate, loadReport]);

  const handleSelectDate = (date: string) => {
    setSelectedDate(date);
    closeNavbar();
  };

  const handleSaveReport = async (payload: ReportPayload) => {
    try {
      await saveReport(payload);
      await loadReport(selectedDate);
      await loadMonthDots(yearMonth);
      notifications.show({
        title: 'Success',
        message: 'Report saved successfully.',
        color: 'green',
      });
    } catch (err) {
      notifications.show({
        title: 'Error',
        message: err instanceof Error ? err.message : 'Failed to save report',
        color: 'red',
      });
    }
  };

  const handleDeleteReport = async () => {
    if (!report?.id) return;
    try {
      await deleteReport(report.id);
      setReport(null);
      await loadMonthDots(yearMonth);
      notifications.show({
        title: 'Deleted',
        message: 'Report deleted successfully.',
        color: 'green',
      });
    } catch (err) {
      notifications.show({
        title: 'Error',
        message: err instanceof Error ? err.message : 'Failed to delete report',
        color: 'red',
      });
    }
  };

  const handleUploadImages = async (
    files: File[],
    currentPayload: ReportPayload
  ) => {
    try {
      let targetReportId = report?.id;

      // If uploading images to a day with no report yet, create the report first
      if (!targetReportId) {
        const saved = await saveReport(currentPayload);
        targetReportId = saved?.id;
        if (!targetReportId) {
          const fetched = await getDayReport(selectedDate);
          targetReportId = fetched?.id;
        }
      }

      if (!targetReportId) {
        throw new Error('Could not resolve report ID for image upload');
      }

      await uploadImages(targetReportId, files);
      await loadReport(selectedDate);
      await loadMonthDots(yearMonth);
      notifications.show({
        title: 'Uploaded',
        message: 'Images uploaded successfully.',
        color: 'green',
      });
    } catch (err) {
      notifications.show({
        title: 'Upload Error',
        message:
          err instanceof Error ? err.message : 'Error while uploading photos',
        color: 'red',
      });
    }
  };

  const handleDeleteImage = async (imageId: number) => {
    try {
      await deleteImage(imageId);
      await loadReport(selectedDate);
      notifications.show({
        title: 'Deleted',
        message: 'Image deleted.',
        color: 'green',
      });
    } catch (err) {
      notifications.show({
        title: 'Error',
        message: err instanceof Error ? err.message : 'Failed to delete image',
        color: 'red',
      });
    }
  };

  const handleImportBackup = async (file: File) => {
    try {
      const result = await importBackup(file);
      await loadMonthDots(yearMonth);
      await loadReport(selectedDate);
      notifications.show({
        title: 'Backup Restored',
        message: result.message || 'Database restored successfully.',
        color: 'green',
      });
    } catch (err) {
      notifications.show({
        title: 'Import Error',
        message: err instanceof Error ? err.message : 'Failed import',
        color: 'red',
      });
    }
  };

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{
        width: 340,
        breakpoint: 'sm',
        collapsed: { mobile: !navbarOpened },
      }}
      padding="md"
    >
      <AppShell.Header>
        <HeaderBar
          opened={navbarOpened}
          onToggleNavbar={toggleNavbar}
          onImportBackup={handleImportBackup}
        />
      </AppShell.Header>

      <AppShell.Navbar p="md">
        <ReportCalendar
          selectedDate={selectedDate}
          reportDates={reportDates}
          onSelectDate={handleSelectDate}
          onMonthChange={setYearMonth}
        />
      </AppShell.Navbar>

      <AppShell.Main>
        <ReportForm
          selectedDate={selectedDate}
          report={report}
          onSaveReport={handleSaveReport}
          onDeleteReport={handleDeleteReport}
          onUploadImages={handleUploadImages}
          onDeleteImage={handleDeleteImage}
        />
      </AppShell.Main>
    </AppShell>
  );
}