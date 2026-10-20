import React from 'react';
import { CompactGlobalSearch } from '../search/CompactGlobalSearch';

export interface NLQueryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery?: string;
}

/**
 * Universal CRM Global Search — Compact Modern Dropdown Integration
 * Replaces the oversized dark modal with the compact, responsive search experience (Screenshot 1).
 * Backward-compatible export for existing dashboard and layout callers.
 */
export const NLQueryModal: React.FC<NLQueryModalProps> = ({ isOpen, onClose, initialQuery }) => {
  return <CompactGlobalSearch isOpen={isOpen} onClose={onClose} initialQuery={initialQuery} />;
};

export default NLQueryModal;
