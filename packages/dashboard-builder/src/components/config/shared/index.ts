/**
 * Shared UI Components for Widget Configuration
 *
 * This module exports reusable form components used throughout the configuration UI.
 */

// Core UI Components
export { Button, type ButtonProps } from './Button';
export { Input, Textarea, type InputProps, type TextareaProps } from './Input';
export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardBody,
  CardFooter,
  type CardProps,
  type CardHeaderProps,
  type CardTitleProps,
  type CardDescriptionProps,
  type CardBodyProps,
  type CardFooterProps,
} from './Card';
export { Badge, DotBadge, type BadgeProps, type DotBadgeProps } from './Badge';

// Form Components
export { FormField, type FormFieldProps } from './FormField';
export { Select, type SelectProps, type SelectOption } from './Select';
export { Toggle, type ToggleProps } from './Toggle';
export { NumberInput, type NumberInputProps } from './NumberInput';
export { ColorPicker, type ColorPickerProps } from './ColorPicker';
export { TabPanel, type TabPanelProps, type Tab } from './TabPanel';
export { CodeEditor, type CodeEditorProps } from './CodeEditor';
export { Accordion, type AccordionProps } from './Accordion';
export { MultiSelect, type MultiSelectProps, type MultiSelectOption } from './MultiSelect';
export { FieldPicker, type FieldPickerProps, type FieldOption } from './FieldPicker';
export { WidgetPicker, type WidgetPickerProps } from './WidgetPicker';
export {
  ValidationMessage,
  ValidationSummary,
  type ValidationMessageProps,
  type ValidationSummaryProps,
  type ValidationMessageType,
} from './ValidationMessage';
