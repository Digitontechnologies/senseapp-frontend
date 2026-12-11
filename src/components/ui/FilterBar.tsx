import { Search } from 'lucide-react';
import { CustomSelect, SelectOption } from './CustomSelect';

interface FilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  courseValue: string;
  onCourseChange: (val: string) => void;
  courses: string[];
  statusValue: string;
  onStatusChange: (val: string) => void;
  statusOptions: SelectOption[];
}

export function FilterBar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search name, email, course...',
  courseValue,
  onCourseChange,
  courses,
  statusValue,
  onStatusChange,
  statusOptions,
}: FilterBarProps) {
  return (
    <div className="dark-glass-card rounded-2xl p-4 grid sm:grid-cols-3 gap-3">
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5 pointer-events-none" />
        <input
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm"
        />
      </div>
      <CustomSelect
        value={courseValue}
        onChange={onCourseChange}
        options={[
          { value: '', label: 'All Courses' },
          ...courses.map((c) => ({ value: c, label: c })),
        ]}
      />
      <CustomSelect
        value={statusValue}
        onChange={onStatusChange}
        options={statusOptions}
      />
    </div>
  );
}
