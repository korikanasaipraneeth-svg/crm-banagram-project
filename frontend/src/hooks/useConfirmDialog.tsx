import React, { useState, useCallback, useRef } from 'react';
import { ConfirmDialog, ConfirmDialogProps } from '../components/common/ConfirmDialog';

export interface ConfirmOptions {
  title: string;
  description: string;
  consequence?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'info' | 'success';
}

export function useConfirmDialog() {
  const [dialogState, setDialogState] = useState<{
    isOpen: boolean;
    options: ConfirmOptions;
    isLoading: boolean;
  }>({
    isOpen: false,
    options: {
      title: 'Confirm Action',
      description: 'Are you sure you want to proceed?',
      variant: 'danger',
    },
    isLoading: false,
  });

  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const confirm = useCallback((options: ConfirmOptions): Promise<boolean> => {
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      setDialogState({
        isOpen: true,
        options,
        isLoading: false,
      });
    });
  }, []);

  const handleConfirm = useCallback(() => {
    setDialogState((prev) => ({ ...prev, isOpen: false }));
    if (resolverRef.current) {
      resolverRef.current(true);
      resolverRef.current = null;
    }
  }, []);

  const handleCancel = useCallback(() => {
    setDialogState((prev) => ({ ...prev, isOpen: false }));
    if (resolverRef.current) {
      resolverRef.current(false);
      resolverRef.current = null;
    }
  }, []);

  const ConfirmDialogComponent = dialogState.isOpen ? (
    <ConfirmDialog
      isOpen={dialogState.isOpen}
      title={dialogState.options.title}
      description={dialogState.options.description}
      consequence={dialogState.options.consequence}
      confirmLabel={dialogState.options.confirmLabel}
      cancelLabel={dialogState.options.cancelLabel}
      variant={dialogState.options.variant}
      isLoading={dialogState.isLoading}
      onConfirm={handleConfirm}
      onCancel={handleCancel}
    />
  ) : null;

  return {
    confirm,
    ConfirmDialogComponent,
  };
}
