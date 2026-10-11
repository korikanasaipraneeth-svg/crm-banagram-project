import React, { useState, useRef, useEffect } from 'react';

export interface MentionUser {
  id: string;
  name: string;
  role?: string;
  avatar?: string;
}

// Default team members list for @mentions across ARSP CRM
export const DEFAULT_MENTION_USERS: MentionUser[] = [
  { id: 'u-1', name: 'Diana Vance', role: 'Platform Admin' },
  { id: 'u-2', name: 'Arthur Pendelton', role: 'Organization Admin' },
  { id: 'u-3', name: 'Marcus Brody', role: 'Executive VP' },
  { id: 'u-4', name: 'Elena Rostova', role: 'Regional Director' },
  { id: 'u-5', name: 'Carlos Mendez', role: 'Branch Manager' },
  { id: 'u-6', name: 'Sarah Chen', role: 'Squad Lead' },
  { id: 'u-7', name: 'Alex Vance', role: 'Sales Executive' },
  { id: 'u-8', name: 'Nisha Patel', role: 'BDE Specialist' },
  { id: 'u-9', name: 'Liam Cooper', role: 'Account Executive' },
];

export interface MentionTextareaProps {
  value: string;
  onChange: (value: string, mentionedUserIds?: string[]) => void;
  placeholder?: string;
  rows?: number;
  className?: string;
  disabled?: boolean;
  users?: MentionUser[];
}

export const MentionTextarea: React.FC<MentionTextareaProps> = ({
  value,
  onChange,
  placeholder = 'Type @ to mention team members...',
  rows = 3,
  className = '',
  disabled = false,
  users = DEFAULT_MENTION_USERS,
}) => {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [cursorPos, setCursorPos] = useState<number>(0);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const filteredUsers = users.filter((u) =>
    u.name.toLowerCase().includes(mentionQuery.toLowerCase()) ||
    (u.role && u.role.toLowerCase().includes(mentionQuery.toLowerCase()))
  );

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    const pos = e.target.selectionStart || 0;
    setCursorPos(pos);

    // Look for @ preceding the cursor
    const textBeforeCursor = text.slice(0, pos);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');

    if (lastAtIndex !== -1) {
      // Ensure there's no whitespace between @ and cursor
      const query = textBeforeCursor.slice(lastAtIndex + 1);
      if (!/\s/.test(query) && query.length <= 25) {
        setMentionQuery(query);
        setShowSuggestions(true);
        setSelectedIndex(0);
      } else {
        setShowSuggestions(false);
      }
    } else {
      setShowSuggestions(false);
    }

    onChange(text);
  };

  const insertMention = (user: MentionUser) => {
    if (!textareaRef.current) return;
    const textBeforeCursor = value.slice(0, cursorPos);
    const textAfterCursor = value.slice(cursorPos);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');

    if (lastAtIndex !== -1) {
      const prefix = textBeforeCursor.slice(0, lastAtIndex);
      const mentionText = `@${user.name} `;
      const newText = `${prefix}${mentionText}${textAfterCursor}`;
      const newCursorPos = prefix.length + mentionText.length;

      setShowSuggestions(false);
      onChange(newText);

      // Re-focus and set cursor position
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
        }
      }, 10);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showSuggestions || filteredUsers.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredUsers.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredUsers.length) % filteredUsers.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      insertMention(filteredUsers[selectedIndex]);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        textareaRef.current &&
        !textareaRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative w-full">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleInputChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        rows={rows}
        disabled={disabled}
        className={`w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-border-dark bg-white dark:bg-surface-dark-subtle text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 focus:border-brand-blue text-xs transition-colors ${className}`}
      />

      {/* Autocomplete suggestions popup */}
      {showSuggestions && filteredUsers.length > 0 && (
        <div
          ref={dropdownRef}
          className="absolute z-50 left-0 bottom-full mb-1 w-64 max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-surface-dark shadow-xl py-1 text-xs animate-in fade-in zoom-in-95 duration-150"
        >
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-slate-800">
            Mention Team Member
          </div>
          {filteredUsers.map((user, idx) => (
            <button
              key={user.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault(); // Keep focus
                insertMention(user);
              }}
              className={`w-full px-3 py-2 text-left flex items-center justify-between transition-colors ${
                idx === selectedIndex
                  ? 'bg-brand-blue/10 text-brand-blue dark:bg-cyan-950/40 dark:text-cyan-400 font-semibold'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 text-slate-700 dark:text-slate-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <div className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-[10px] font-bold flex items-center justify-center text-slate-600 dark:text-slate-300">
                  {user.name.charAt(0)}
                </div>
                <span>{user.name}</span>
              </div>
              {user.role && (
                <span className="text-[10px] text-slate-400">{user.role}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
