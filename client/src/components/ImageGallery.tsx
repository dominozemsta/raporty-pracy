import { SimpleGrid, Box, Image, ActionIcon } from "@mantine/core";
import { modals } from "@mantine/modals";
import { IconTrash } from "@tabler/icons-react";
import type { Image as ReportImage } from '../types';

interface ImageGalleryProps {
    images: ReportImage[];
    onImageDelete: (imageId: number) => Promise<void>;
}

export function ImageGallery({ images, onImageDelete }: ImageGalleryProps) {
    if(images.length === 0) return null;

    const confirmDelete = (imageId: number) => {
        modals.openConfirmModal({
            title: 'Delete Image',
            children: 'Do you want to delete this photo?',
            labels: { confirm: 'Delete', cancel: 'Cancel' },
            confirmProps: { color : 'red' },
            onConfirm: () => onImageDelete(imageId),
        });
    };

    return (
        <SimpleGrid cols={{ base: 2, sm: 3, md: 4 }} spacing="sm">
      {images.map((img) => {
        const imgSrc = img.url || img.path || `/api/images/${img.id}`;
        return (
          <Box key={img.id} pos="relative">
            <Image
              src={imgSrc}
              alt={img.filename || 'report attachment'}
              radius="md"
              h={130}
              fit="cover"
            />
            <ActionIcon
              pos="absolute"
              top={6}
              right={6}
              size="sm"
              variant="filled"
              color="red"
              title="Delete image"
              onClick={() => confirmDelete(img.id)}
            >
              <IconTrash size={14} />
            </ActionIcon>
          </Box>
        );
      })}
    </SimpleGrid>
    );
}