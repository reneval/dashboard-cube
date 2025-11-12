import React from 'react';
import { useFormContext } from 'react-hook-form';

export interface FormToggleProps {
  name: string;
  label?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
  onChange?: (value: boolean) => void;
}

export const FormToggle: React.FC<FormToggleProps> = ({
  name,
  label,
  description,
  disabled = false,
  className = '',
  onChange,
}) => {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext();

  const currentValue = watch(name) || false;
  const error = errors[name]?.message as string | undefined;

  const handleToggle = () => {
    if (!disabled) {
      const newValue = !currentValue;
      setValue(name, newValue, { shouldValidate: true, shouldDirty: true });
      if (onChange) {
        onChange(newValue);
      }
    }
  };

  return (
    <div className={`form-field ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex-1">
          {label && (
            <label htmlFor={name} className="block text-sm font-medium text-gray-700">
              {label}
            </label>
          )}
          {description && (
            <p className="text-sm text-gray-500 mt-0.5">{description}</p>
          )}
        </div>

        <div className="ml-4">
          <input
            type="checkbox"
            id={name}
            {...register(name)}
            className="sr-only"
            disabled={disabled}
          />

          <button
            type="button"
            role="switch"
            aria-checked={currentValue}
            aria-label={label}
            onClick={handleToggle}
            disabled={disabled}
            className={`
              relative inline-flex h-6 w-11 items-center rounded-full transition-colors
              focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
              ${currentValue ? 'bg-blue-600' : 'bg-gray-200'}
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
            `}
          >
            <span
              className={`
                inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                ${currentValue ? 'translate-x-6' : 'translate-x-1'}
              `}
            />
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-1 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};
