import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  isLoading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Delete',
  isLoading = false,
}) => (
  <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-sm">
    <div className="flex items-start gap-3">
      <div className="p-2 rounded-lg bg-red-50 text-red-600 flex-shrink-0">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <p className="text-sm text-slate-600 leading-relaxed">{description}</p>
    </div>
    <div className="flex justify-end gap-2 mt-6">
      <Button variant="outline" size="sm" onClick={onClose} disabled={isLoading}>
        Cancel
      </Button>
      <Button variant="danger" size="sm" onClick={onConfirm} isLoading={isLoading}>
        {confirmLabel}
      </Button>
    </div>
  </Modal>
);
