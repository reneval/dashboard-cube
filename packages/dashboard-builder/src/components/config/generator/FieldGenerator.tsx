import React from 'react';
import { useFormContext } from 'react-hook-form';
import { FormInput } from '../form/FormInput';
import { FormSelect } from '../form/FormSelect';
import { FormToggle } from '../form/FormToggle';
import { FormColorPicker } from '../form/FormColorPicker';
import { type FieldMetadata, filterConditionalFields } from './fieldMetadata';

/**
 * FieldGenerator - Auto-generates form fields from metadata
 *
 * Renders appropriate form components based on field type and configuration.
 * Supports: text, number, select, toggle, color
 * Handles conditional rendering based on form values
 *
 * @example
 * <FieldGenerator fields={basicFieldMetadata} />
 */

export interface FieldGeneratorProps {
  fields: FieldMetadata[];
  className?: string;
}

export const FieldGenerator: React.FC<FieldGeneratorProps> = ({
  fields,
  className = '',
}) => {
  const { watch } = useFormContext();
  const formValues = watch();

  // Filter fields based on conditional rendering (showIf)
  const visibleFields = filterConditionalFields(fields, formValues);
  const renderField = (field: FieldMetadata) => {
    // Common props
    const commonProps = {
      name: field.name,
      label: field.label,
      required: field.required,
      disabled: field.disabled,
    };

    switch (field.type) {
      case 'text':
      case 'email':
      case 'url':
        return (
          <FormInput
            {...commonProps}
            type={field.type}
            placeholder={field.placeholder}
            description={field.description}
          />
        );

      case 'number':
        return (
          <FormInput
            {...commonProps}
            type="number"
            placeholder={field.placeholder}
            description={field.description}
            min={field.min}
            max={field.max}
            step={field.step}
          />
        );

      case 'select':
        return (
          <FormSelect
            {...commonProps}
            options={field.options || []}
            placeholder={field.placeholder}
            description={field.description}
          />
        );

      case 'toggle':
        return (
          <FormToggle
            {...commonProps}
            description={field.description}
          />
        );

      case 'color':
        return (
          <FormColorPicker
            {...commonProps}
            description={field.description}
          />
        );

      default:
        console.warn(`[FieldGenerator] Unsupported field type: ${field.type}`);
        return null;
    }
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {visibleFields.map((field) => (
        <div key={field.name}>
          {renderField(field)}
        </div>
      ))}
    </div>
  );
};
