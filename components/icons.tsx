/* The line icons of the design files (docs/ui/design/*.dc.html), all decorative. */
import type { ReactNode } from "react";

function Icon({ size = 22, width = 2, children }: { size?: number; width?: number; children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export const MenuIcon = () => (
  <Icon>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Icon>
);

export const CameraIcon = () => (
  <Icon>
    <path d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
    <circle cx="12" cy="12.5" r="3.5" />
  </Icon>
);

export const ListIcon = () => (
  <Icon>
    <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />
  </Icon>
);

export const ProfileIcon = () => (
  <Icon>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 20c1.5-4 4.5-5.5 8-5.5s6.5 1.5 8 5.5" />
  </Icon>
);

export const CloseIcon = () => (
  <Icon>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);

export const ChevronRightIcon = ({ size = 20 }: { size?: number }) => (
  <Icon size={size}>
    <path d="M9 6l6 6-6 6" />
  </Icon>
);

export const ChevronLeftIcon = () => (
  <Icon>
    <path d="M15 6l-6 6 6 6" />
  </Icon>
);

export const WarningIcon = ({ size = 24 }: { size?: number }) => (
  <Icon size={size} width={2.2}>
    <path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
    <path d="M12 9v4M12 17h.01" />
  </Icon>
);

export const ChevronDownIcon = () => (
  <Icon size={20}>
    <path d="M6 9l6 6 6-6" />
  </Icon>
);

export const SearchIcon = () => (
  <Icon size={32} width={2.4}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M15.5 15.5L21 21" />
  </Icon>
);

/* Checkpoint 3 (docs/ui/UPDATES-03.md): the gallery button and the state circles. */
type Sized = { size?: number };

export const PictureIcon = ({ size = 26 }: Sized) => (
  <Icon size={size}>
    <rect x="3" y="4" width="18" height="16" rx="2.5" />
    <circle cx="9" cy="10" r="1.8" />
    <path d="M21 16l-5-5-8 9" />
  </Icon>
);

export const FileXIcon = ({ size = 44 }: Sized) => (
  <Icon size={size} width={1.8}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5" />
    <path d="M9.5 13l5 5M14.5 13l-5 5" />
  </Icon>
);

export const WifiOffIcon = ({ size = 44 }: Sized) => (
  <Icon size={size} width={1.8}>
    <path d="M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8a15 15 0 0 0-8.4-3.7M5 12.9a10 10 0 0 1 5-2.7M19 12.9a10 10 0 0 0-2.7-2" />
    <path d="M8.5 16.4a5 5 0 0 1 7 0" />
    <path d="M12 20h.01" />
    <path d="M3 3l18 18" />
  </Icon>
);

export const TriangleAlertIcon = ({ size = 44 }: Sized) => (
  <Icon size={size} width={1.8}>
    <path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
    <path d="M12 9v4M12 17h.01" />
  </Icon>
);

export const CameraOffIcon = ({ size = 44 }: Sized) => (
  <Icon size={size} width={1.8}>
    <path d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
    <circle cx="12" cy="12.5" r="3.5" />
    <path d="M3 3l18 18" />
  </Icon>
);

export const ListOutlineIcon = ({ size = 38 }: Sized) => (
  <Icon size={size} width={1.8}>
    <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />
  </Icon>
);

/* The Waiting List button's "person with a plus" (UPDATES-05 §2). */
export const PersonPlusIcon = () => (
  <Icon size={20} width={2.2}>
    <circle cx="9" cy="8" r="4" />
    <path d="M2 21c0-3.9 3.1-7 7-7s7 3.1 7 7" />
    <path d="M19 8v6M16 11h6" />
  </Icon>
);

/* The joined / already-joined check (UPDATES-05 §3). */
export const CheckIcon = () => (
  <Icon size={32} width={2.6}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icon>
);

/* Checkpoint 6 (docs/ui/UPDATES-06.md). */
export const InfoIcon = ({ size = 20 }: Sized) => (
  <Icon size={size} width={2.2}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </Icon>
);

export const BackIcon = () => (
  <Icon width={2.2}>
    <path d="M15 5l-7 7 7 7" />
  </Icon>
);

export const TrashIcon = () => (
  <Icon size={20}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
  </Icon>
);

export const PhotoScanIcon = () => (
  <Icon size={20}>
    <path d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" />
    <circle cx="12" cy="13" r="3.5" />
  </Icon>
);

export const ListSearchIcon = () => (
  <Icon size={20} width={2.2}>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M15.5 15.5L21 21" />
  </Icon>
);
