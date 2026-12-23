import type React from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import type { VariantProps } from 'class-variance-authority';
import type { LucideIcon } from 'lucide-react';
import type { Accept } from 'react-dropzone';
import type { FieldPath, FieldValues } from 'react-hook-form';
import type { badgeVariants, buttonVariants } from '@/constants/style/variants';
import type { ChatMessage, ConversationSummary } from './chat.types';
import type { Notification } from './notification.types';
import type { Role } from './user.types';

export interface ICommonComponent {
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  id?: string;
}

export interface ICommonModalProps extends ICommonComponent {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  title?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
}

export interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  onValueChange?: (value: string) => void;
}

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  message?: string;
}

export interface IMasterButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  isLoading?: boolean;
  loadingText?: string;
}

export interface FormInputItemProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  requiredStar?: boolean;
}

export interface SwitchWithLabelProps {
  id?: string;
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export interface IBaseModal {
  isOpen: boolean;
  title?: string;
  setIsOpen: (open: boolean) => void;
  disableOutsideClick?: boolean;
  className?: string;
  children?: React.ReactNode;
  variant?: 'primary' | 'destructive';
  onConfirm?: () => void;
  onCancel?: () => void;
  proceedText?: string;
  cancelText?: string;
  isLoading?: boolean;
  isDisabled?: boolean;
  description?: string;
  viewOnly?: boolean;
  footerLeftContent?: React.ReactNode;
  showModalFooter?: boolean;
}

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  confirmText?: string;
  loadingLabel?: string;
  isLoading?: boolean;
  variant?: 'default' | 'danger';
  children?: React.ReactNode;
}

export interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data?: TData[];
  isLoading?: boolean;
  totalPages?: number;
  currentPage?: number;
  onPageChange?: (page: number) => void;
  searchPlaceholder?: string;
  onSearch?: (term: string) => void;
  pageSize?: number;
}

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export interface FileUploadZoneProps {
  accept?: Accept;
  maxSize?: number;
  onFilesSelected: (files: File[]) => void;
  multiple?: boolean;
  className?: string;
}

export interface HeaderProps {
  className?: string;
}

export interface LoadingSpinnerProps {
  fullscreen?: boolean;
  message?: string;
  className?: string;
}

export interface NotificationPanelProps {
  notifications: Notification[];
  unreadCount: number;
  isLoading?: boolean;
  onMarkAllRead: () => void;
  onMarkRead: (id: string) => void;
}

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  className?: string;
}

export interface TimelineStage {
  name: string;
  status: 'done' | 'current' | 'upcoming';
  date?: string;
}

export interface ProjectTimelineProps {
  stages: TimelineStage[];
  className?: string;
}

export interface SidebarProps {
  className?: string;
}

export interface StatsCardProps {
  label?: string;
  title?: string;
  value: React.ReactNode;
  subtitle?: string;
  trend?: 'up' | 'down';
  trendLabel?: string;
  icon?: LucideIcon | React.ReactNode;
  className?: string;
}

export interface StatusBadgeProps {
  status: string;
  type: 'project' | 'milestone' | 'team';
  className?: string;
}

export interface AuthLayoutProps {
  children: React.ReactNode;
}

export interface SidebarContextType {
  isOpen: boolean;
  toggle: () => void;
  close: () => void;
}

export interface RoleGuardProps {
  allowedRoles?: Role[];
}

export interface ProfileInfoRowProps {
  icon: React.ElementType;
  label: string;
  value?: string | null;
}

export interface AvatarInitialProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

export interface NewChatModalProps {
  onStart: (userId: string) => Promise<void>;
  onClose: () => void;
}

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  shimmer?: boolean;
}

export interface SkeletonTextProps {
  lines?: number;
  className?: string;
  lineHeight?: string;
}

export interface SkeletonCircleProps {
  size?: string;
  className?: string;
}

export interface SkeletonBadgeProps {
  width?: string;
  className?: string;
}

export interface SkeletonBlockProps {
  height?: string;
  width?: string;
  radius?: string;
  className?: string;
}

export interface SkeletonRowProps {
  cols?: number;
  className?: string;
}

export interface CardsGridSkeletonProps {
  cards?: number;
}

export interface NotificationDropdownSkeletonProps {
  count?: number;
}

export interface TableSkeletonProps {
  rows?: number;
  cols?: number;
}

export interface RadioGroupContextValue {
  value?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  disabled?: boolean;
}

export interface RadioGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  disabled?: boolean;
}

export interface RadioGroupItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
}

export type FormFieldContextValue<
  TFieldValues extends FieldValues = FieldValues,
  TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>
> = {
  name: TName;
};

export type FormItemContextValue = {
  id: string;
};

export interface SocketStatusProps {
  className?: string;
}

export interface SocketProviderProps {
  children: React.ReactNode;
}

export interface LoadingSpinnerContentProps {
  message?: string;
}

export interface ConversationItemProps {
  convo: ConversationSummary;
  isActive: boolean;
  onClick: () => void;
}

export interface MessageBubbleProps {
  msg: ChatMessage;
  isOwn: boolean;
  onDelete: (id: string) => void;
}

export interface ChatWindowProps {
  conversationId: string;
  otherName: string;
}

export interface FormatSelectorProps {
  format: string;
  setFormat: (v: string) => void;
}
