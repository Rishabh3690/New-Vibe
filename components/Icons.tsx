import React from "react";

export interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
}

const baseProps = (size: number | undefined, className?: string) => ({
  width: size ?? 16,
  height: size ?? 16,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true as const,
  className,
});

export function PlayIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <polygon points="6.5 4.5 19.5 12 6.5 19.5 6.5 4.5" />
    </svg>
  );
}

export function PauseIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <rect x="6.5" y="4.5" width="3.8" height="15" rx="1.2" />
      <rect x="13.7" y="4.5" width="3.8" height="15" rx="1.2" />
    </svg>
  );
}

export function SkipBackIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <line x1="6" y1="5.5" x2="6" y2="18.5" />
      <polygon points="18.5 5.5 9 12 18.5 18.5 18.5 5.5" />
    </svg>
  );
}

export function SkipForwardIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <polygon points="5.5 5.5 15 12 5.5 18.5 5.5 5.5" />
      <line x1="18" y1="5.5" x2="18" y2="18.5" />
    </svg>
  );
}

export function VolumeIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M4.5 9.5H8L13 5V19L8 14.5H4.5V9.5Z" />
      <path d="M16.2 8.8C17.2 9.8 17.8 10.9 17.8 12C17.8 13.1 17.2 14.2 16.2 15.2" />
      <path d="M18.9 6.3C20.5 7.9 21.3 9.9 21.3 12C21.3 14.1 20.5 16.1 18.9 17.7" />
    </svg>
  );
}

export function RepeatIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M17.5 4L20.5 7L17.5 10" />
      <path d="M4 11V9.5C4 8.1 5.1 7 6.5 7H20" />
      <path d="M6.5 20L3.5 17L6.5 14" />
      <path d="M20 13V14.5C20 15.9 18.9 17 17.5 17H4" />
    </svg>
  );
}

export function ShuffleIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M17.5 4.5L20.5 7.5L17.5 10.5" />
      <path d="M17.5 13.5L20.5 16.5L17.5 19.5" />
      <path d="M3.5 16.5H7.2C8.3 16.5 9.3 15.9 9.9 15L14.1 9C14.7 8.1 15.7 7.5 16.8 7.5H20.2" />
      <path d="M3.5 7.5H7.2C8.1 7.5 8.9 7.9 9.5 8.6" />
      <path d="M14.3 15.2C14.9 16 15.8 16.5 16.8 16.5H20.2" />
    </svg>
  );
}

export function BoltIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M13.5 3L5.5 13.2H11.8L10.5 21L18.5 10.8H12.2L13.5 3Z" />
    </svg>
  );
}

export function BarsIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <line x1="5" y1="19" x2="5" y2="12" />
      <line x1="9.7" y1="19" x2="9.7" y2="6" />
      <line x1="14.3" y1="19" x2="14.3" y2="10" />
      <line x1="19" y1="19" x2="19" y2="4.5" />
    </svg>
  );
}

export function ExpandIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M4.5 9.5V4.5H9.5" />
      <path d="M14.5 4.5H19.5V9.5" />
      <path d="M19.5 14.5V19.5H14.5" />
      <path d="M9.5 19.5H4.5V14.5" />
    </svg>
  );
}

export function CollapseIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M9.5 4.5V9.5H4.5" />
      <path d="M19.5 9.5H14.5V4.5" />
      <path d="M14.5 19.5V14.5H19.5" />
      <path d="M4.5 14.5H9.5V19.5" />
    </svg>
  );
}

export function QueueIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <line x1="4" y1="6.5" x2="14.5" y2="6.5" />
      <line x1="4" y1="11.5" x2="14.5" y2="11.5" />
      <line x1="4" y1="16.5" x2="10.5" y2="16.5" />
      <circle cx="17.5" cy="15.5" r="2.5" />
      <path d="M20 15.5V7.5L17.5 8.6" />
    </svg>
  );
}

export function PlayNextIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <line x1="4" y1="6.5" x2="14" y2="6.5" />
      <line x1="4" y1="11.5" x2="11" y2="11.5" />
      <line x1="4" y1="16.5" x2="14" y2="16.5" />
      <polygon points="15.5 8.2 20.5 11.5 15.5 14.8 15.5 8.2" />
    </svg>
  );
}

export function AddQueueIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <line x1="4" y1="6.5" x2="14.5" y2="6.5" />
      <line x1="4" y1="11.5" x2="12" y2="11.5" />
      <line x1="4" y1="16.5" x2="10" y2="16.5" />
      <line x1="17.5" y1="12" x2="17.5" y2="18.5" />
      <line x1="14.2" y1="15.2" x2="20.8" y2="15.2" />
    </svg>
  );
}

export function LockIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.2" />
      <path d="M8.5 10.5V7.5C8.5 5.6 10.1 4 12 4C13.9 4 15.5 5.6 15.5 7.5V10.5" />
    </svg>
  );
}

export function UploadIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M12 15.5V4.5" />
      <path d="M7.5 9L12 4.5L16.5 9" />
      <path d="M4.5 15.5V18C4.5 19.1 5.4 20 6.5 20H17.5C18.6 20 19.5 19.1 19.5 18V15.5" />
    </svg>
  );
}

export function SlidersIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <line x1="5" y1="7" x2="19" y2="7" />
      <line x1="5" y1="12" x2="19" y2="12" />
      <line x1="5" y1="17" x2="19" y2="17" />
      <circle cx="9" cy="7" r="2" fill="#090e15" />
      <circle cx="15" cy="12" r="2" fill="#090e15" />
      <circle cx="10.5" cy="17" r="2" fill="#090e15" />
    </svg>
  );
}

export function DiscIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="2.2" />
      <path d="M7.8 7.8C8.8 6.8 10.1 6.2 11.5 6.1" />
    </svg>
  );
}

export function LibraryIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <rect x="4" y="5" width="3.5" height="14" rx="1" />
      <rect x="9.5" y="5" width="3.5" height="14" rx="1" />
      <path d="M15.2 5.5L19.5 18.2L16.3 19.2L12 6.5" opacity="0" />
      <rect x="15.2" y="6" width="3.5" height="13" rx="1" />
    </svg>
  );
}

export function MusicIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <circle cx="7.5" cy="17" r="2.8" />
      <circle cx="17" cy="15.2" r="2.8" />
      <path d="M10.3 17V6.2L19.8 4.4V15.2" />
    </svg>
  );
}

export function SearchIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <line x1="15.5" y1="15.5" x2="20" y2="20" />
    </svg>
  );
}

export function CheckIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M4.5 12.5L9.5 17.5L19.5 6.8" />
    </svg>
  );
}

export function CloseIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
  );
}

export function PlusIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

export function EditIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M4 20H8L18.8 9.2L14.8 5.2L4 16V20Z" />
      <line x1="12.5" y1="7.5" x2="16.5" y2="11.5" />
    </svg>
  );
}

export function TrashIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <line x1="4.5" y1="7" x2="19.5" y2="7" />
      <path d="M9 7V5C9 4.4 9.4 4 10 4H14C14.6 4 15 4.4 15 5V7" />
      <path d="M6.8 7L7.6 18.6C7.7 19.4 8.3 20 9.1 20H14.9C15.7 20 16.3 19.4 16.4 18.6L17.2 7" />
    </svg>
  );
}

export function FolderPlusIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M3.5 7.5C3.5 6.4 4.4 5.5 5.5 5.5H9.5L11.5 7.8H18.5C19.6 7.8 20.5 8.7 20.5 9.8V17.5C20.5 18.6 19.6 19.5 18.5 19.5H5.5C4.4 19.5 3.5 18.6 3.5 17.5V7.5Z" />
      <line x1="12" y1="11" x2="12" y2="16" />
      <line x1="9.5" y1="13.5" x2="14.5" y2="13.5" />
    </svg>
  );
}

export function ChevronDownIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M6.5 9.5L12 15L17.5 9.5" />
    </svg>
  );
}

export function ChevronUpIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M6.5 14.5L12 9L17.5 14.5" />
    </svg>
  );
}

export function ArrowUpIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <line x1="12" y1="19" x2="12" y2="5.5" />
      <path d="M6.5 10.5L12 5L17.5 10.5" />
    </svg>
  );
}

export function ArrowDownIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <line x1="12" y1="5" x2="12" y2="18.5" />
      <path d="M6.5 13.5L12 19L17.5 13.5" />
    </svg>
  );
}

export function GripIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <circle cx="9" cy="6.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="6.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="9" cy="17.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="15" cy="17.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ResetIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M4.5 11.5C4.8 7.5 8.1 4.5 12 4.5C16.1 4.5 19.5 7.9 19.5 12C19.5 16.1 16.1 19.5 12 19.5C9.4 19.5 7.1 18.2 5.8 16.2" />
      <path d="M4.5 6.8V11.5H9.2" />
    </svg>
  );
}

export function AlertIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M12 4L20.5 19H3.5L12 4Z" />
      <line x1="12" y1="9.5" x2="12" y2="14" />
      <circle cx="12" cy="16.6" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function InfoIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <circle cx="12" cy="12" r="8.5" />
      <line x1="12" y1="11" x2="12" y2="16.2" />
      <circle cx="12" cy="7.8" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ImageIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <rect x="3.5" y="5" width="17" height="14" rx="2" />
      <circle cx="8.8" cy="9.8" r="1.5" />
      <path d="M5 17L10.5 12L14 15.2L16.5 13L19.5 17" />
    </svg>
  );
}

export function ExternalLinkIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M14 5H19V10" />
      <line x1="19" y1="5" x2="11" y2="13" />
      <path d="M17.5 14V18C17.5 18.8 16.8 19.5 16 19.5H6C5.2 19.5 4.5 18.8 4.5 18V8C4.5 7.2 5.2 6.5 6 6.5H10" />
    </svg>
  );
}

export function VideoIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <rect x="3" y="5.5" width="18" height="13" rx="2.8" />
      <polygon points="10.2 9.2 15.4 12 10.2 14.8 10.2 9.2" />
    </svg>
  );
}

export function BookmarkIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M6.5 4.5H17.5V19.5L12 15.8L6.5 19.5V4.5Z" />
      <path d="M9.5 10.2L11.3 12L14.8 8.5" />
    </svg>
  );
}

export function ScissorsIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <circle cx="6.2" cy="6.8" r="2.7" />
      <circle cx="6.2" cy="17.2" r="2.7" />
      <line x1="8.4" y1="8.4" x2="19.5" y2="17.5" />
      <line x1="8.4" y1="15.6" x2="19.5" y2="6.5" />
    </svg>
  );
}

export function LayersIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <polygon points="12 3.5 3.5 8 12 12.5 20.5 8 12 3.5" />
      <path d="M3.5 12.5L12 17L20.5 12.5" />
      <path d="M3.5 16.5L12 21L20.5 16.5" />
    </svg>
  );
}

export function DownloadIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M12 4.5V15" />
      <path d="M7.5 10.5L12 15L16.5 10.5" />
      <path d="M4.5 16.5V18.5C4.5 19.6 5.4 20.5 6.5 20.5H17.5C18.6 20.5 19.5 19.6 19.5 18.5V16.5" />
    </svg>
  );
}

export function CopyIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <path d="M5.5 15.5H5C4.2 15.5 3.5 14.8 3.5 14V5C3.5 4.2 4.2 3.5 5 3.5H14C14.8 3.5 15.5 4.2 15.5 5V5.5" />
    </svg>
  );
}

export function FlipIcon({ size, className, ...rest }: IconProps) {
  return (
    <svg {...baseProps(size, className)} {...rest}>
      <path d="M4.5 8.5H19.5" />
      <path d="M15.5 4.5L19.5 8.5L15.5 12.5" />
      <path d="M19.5 15.5H4.5" />
      <path d="M8.5 11.5L4.5 15.5L8.5 19.5" />
    </svg>
  );
}
