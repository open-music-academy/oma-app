import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './ui/button.tsx';
import { FileIcon, TrashIcon } from './icons/icons.tsx';

export type UploadListItem = {
  key: string;
  name: string;
  url: string;
  // Shows the file itself as the thumbnail instead of a file icon
  isImage?: boolean;
};

type UploadListProps = {
  items: UploadListItem[];
  onRemove?: (key: string) => void;
  // Hides the remove buttons
  disabled?: boolean;
};

/*
 * A list of uploaded files in the look of antd's Upload with listType "picture", which it replaces (Phase 5, step 13):
 * a framed row per file with a 48 px thumbnail (the image itself or a file icon), the name as a link that opens the
 * file in a new tab, and a remove button. The links are marked with data-slot, so that the application's element
 * rules for links (underline, color) leave them alone.
 */
export function UploadList({ items, onRemove, disabled = false }: UploadListProps) {
  const { t } = useTranslation('uploadList');

  if (!items.length) {
    return null;
  }

  return (
    <ul data-slot="upload-list" className="m-0 flex list-none flex-col gap-2 p-0 pt-2">
      {items.map(item => (
        <li key={item.key} className="flex h-[66px] items-center gap-2 rounded-lg border border-border p-2">
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={-1}
            data-slot="upload-list-thumbnail"
            className="flex size-12 shrink-0 items-center justify-center overflow-hidden"
          >
            {item.isImage ? (
              <img src={item.url} alt={item.name} className="size-12 object-contain" />
            ) : (
              // The color on a wrapper: an unlayered rule on the icon's .anticon class beats a Tailwind class on it
              <span className="flex text-[26px] text-primary">
                <FileIcon />
              </span>
            )}
          </a>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            title={item.name}
            data-slot="upload-list-name"
            className="min-w-0 flex-1 truncate px-2 text-primary hover:text-primary-hover"
          >
            {item.name}
          </a>
          {!disabled && (
            <Button
              variant="ghost"
              size="icon-sm"
              title={t('removeFile')}
              className="text-black/45"
              onClick={() => onRemove?.(item.key)}
            >
              <TrashIcon aria-label="delete" />
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
