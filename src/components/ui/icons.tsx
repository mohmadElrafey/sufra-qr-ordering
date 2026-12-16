import type { ReactNode } from "react";

type IconProps = { className?: string };

function Icon({ className = "size-5", children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const BellIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 18h16M6 18a6 6 0 0 1 12 0M12 9V7M10 6h4" />
  </Icon>
);
export const PlusIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);
export const MinusIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 12h14" />
  </Icon>
);
export const CloseIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m6 6 12 12M18 6 6 18" />
  </Icon>
);
export const CheckIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Icon>
);
/** Points towards the start of the line, so it turns around in Arabic. */
export const UndoIcon = ({ className = "size-5" }: IconProps) => (
  <Icon className={`${className} rtl:-scale-x-100`}>
    <path d="M9 6 4 11l5 5M4 11h10a5.5 5.5 0 0 1 0 9h-3" />
  </Icon>
);
export const ForwardIcon = ({ className = "size-5" }: IconProps) => (
  <Icon className={`${className} rtl:-scale-x-100`}>
    <path d="m9 5 7 7-7 7" />
  </Icon>
);
export const OpenIcon = ({ className = "size-5" }: IconProps) => (
  <Icon className={`${className} rtl:-scale-x-100`}>
    <path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" />
  </Icon>
);
export const SoundIcon = ({ on, className = "size-5" }: IconProps & { on: boolean }) => (
  <Icon className={`${className} rtl:-scale-x-100`}>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" />
    {on ? (
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
    ) : (
      <path d="m16 9.5 5 5M21 9.5l-5 5" />
    )}
  </Icon>
);
export const PrintIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7 9V4h10v5M7 17H4v-8h16v8h-3M7 14h10v6H7z" />
  </Icon>
);
export const QrIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2M20 14v2M14 20h2M18 18h2v2" />
  </Icon>
);
export const PhoneIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7 3h10v18H7zM11 18h2" />
  </Icon>
);
export const PanIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3 10h13v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-3ZM16 11h5M7 6.500c0-1.500 1.500-1.500 1.500-3M11.500 6.500c0-1.500 1.500-1.500 1.500-3" />
  </Icon>
);
export const UpIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m6 14 6-6 6 6" />
  </Icon>
);
export const DownIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m6 10 6 6 6-6" />
  </Icon>
);
export const EditIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 20l1-4.5L16 4.5 19.5 8 8.5 19 4 20ZM13.5 7l3.5 3.5" />
  </Icon>
);
export const TrashIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10.5 11v5M13.5 11v5" />
  </Icon>
);
export const EyeIcon = ({ open, ...p }: IconProps & { open: boolean }) => (
  <Icon {...p}>
    <path d="M2.5 12C5 7.5 8.3 5.5 12 5.5s7 2 9.5 6.5c-2.5 4.5-5.8 6.5-9.5 6.5S5 16.5 2.5 12Z" />
    <circle cx="12" cy="12" r="2.5" />
    {!open && <path d="M4 20 20 4" />}
  </Icon>
);
export const MoreIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3.5" />
  </Icon>
);
