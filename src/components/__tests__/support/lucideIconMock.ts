/**
 * @license
 * SPDX-FileCopyrightText: 2024-2026 AskKim
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Shared decorative icon mock for component suites. Every icon renders null, keeping labels,
 * roles and DOM hooks without rebuilding SVG trees. Each suite calls this from its own hoisted
 * `vi.mock('lucide-react')` factory.
 */
export function createDecorativeIconMock(): Record<string, () => null> {
  const Icon = () => null;
  const icons = [
    'Activity', 'AlertCircle', 'AlertTriangle', 'Archive', 'ArchiveRestore', 'ArrowDown',
    'ArrowDownUp', 'ArrowLeft', 'ArrowLeftRight', 'ArrowRight', 'ArrowRightLeft', 'ArrowUp',
    'ArrowUpRight', 'ArrowUpToLine', 'Award', 'Baby', 'BarChart3', 'Bell', 'BellRing', 'Bold',
    'BookOpen', 'Bug', 'Building2', 'Calculator', 'Calendar', 'CalendarCheck', 'CalendarClock',
    'CalendarDays', 'CalendarPlus', 'Camera', 'Car', 'Check', 'CheckCircle2', 'CheckSquare',
    'ChevronDown', 'ChevronLeft', 'ChevronRight', 'ChevronUp', 'Circle', 'ClipboardCheck',
    'ClipboardList', 'Clock', 'Cloud', 'CloudOff', 'CloudSun', 'Code2', 'Columns2', 'Compass',
    'Copy', 'CornerDownLeft', 'Cpu', 'Database', 'Dna', 'DollarSign', 'Download', 'Edit3',
    'ExternalLink', 'Eye', 'EyeOff', 'FileArchive', 'FileBarChart2', 'FileCode2', 'FileDown',
    'FileJson2', 'FilePlus2', 'FileSpreadsheet', 'FileText', 'FileUp', 'Flag', 'FolderInput',
    'FolderOpen', 'FolderSearch', 'FolderSync', 'FolderUp', 'GanttChart', 'Gavel', 'GitBranch',
    'GitFork', 'Globe', 'GraduationCap', 'GripVertical', 'HardDrive', 'Hash', 'Heading2',
    'Heart', 'HeartPulse', 'HelpCircle', 'Home', 'Image', 'ImageOff', 'Images', 'Info',
    'Italic', 'KeyRound', 'Keyboard', 'Layers', 'LayoutGrid', 'Lightbulb', 'Link2', 'List',
    'ListChecks', 'ListFilter', 'ListOrdered', 'Loader2', 'Lock', 'LogOut', 'Mail', 'MapPin',
    'Maximize2', 'Menu', 'Monitor', 'Moon', 'Package', 'Palette', 'PawPrint', 'Pencil', 'Phone',
    'Pin', 'Plus', 'Printer', 'QrCode', 'Radio', 'Receipt', 'RefreshCw', 'RotateCcw', 'Save',
    'Scale', 'ScanText', 'Scissors', 'Search', 'Send', 'Settings', 'Share2', 'ShieldAlert',
    'ShieldBan', 'ShieldCheck', 'SkipForward', 'Sliders', 'SlidersHorizontal', 'Smartphone',
    'Smile', 'Sparkles', 'Sprout', 'Square', 'Star', 'Stethoscope', 'StickyNote', 'Sun',
    'Tablet', 'Tag', 'Terminal', 'Trash2', 'TrendingDown', 'TrendingUp', 'Trophy', 'Undo2',
    'Unlock', 'Upload', 'UserPlus', 'Users', 'Wifi', 'WifiOff', 'Wrench', 'X', 'Zap', 'ZoomIn',
    'ZoomOut',
  ];
  return Object.fromEntries(icons.map((name) => [name, Icon]));
}
