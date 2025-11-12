import React from 'react';
import { useFormContext } from 'react-hook-form';

export interface FormInputProps {
  name: string;
  label?: string;
  placeholder?: string;
  type?: 'text' | 'number' | 'email' | 'password' | 'url';
  disabled?: boolean;
  required?: boolean;
  helpText?: string;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
}

export const FormInput: React.FC<FormInputProps> = ({
  name,
  label,
  placeholder,
  type = 'text',
  disabled = false,
  required = false,
  helpText,
  prefix,
  suffix,
  min,
  max,
  step,
  className = '',
}) => {
  const {
    register,
    formState: { errors },
  } = useFormContext();

  const error = errors[name]?.message as string | undefined;

  return (
    <div className={`form-field ${className}`}>
      {label && (
        <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-1">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}

      <div className="relative">
        {prefix && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
            {prefix}
          </div>
        )}

        <input
          id={name}
          type={type}
          disabled={disabled}
          placeholder={placeholder}
          {...register(name, {
            valueAsNumber: type === 'number',
            setValueAs: (value) => {
              if (type === 'number') {
                // Convert empty string to undefined, not NaN
                if (value === '' || value === null) return undefined;
                const num = Number(value);
                return isNaN(num) ? undefined : num;
              }
              return value;
            },
            required: required ? `${label || name} is required` : false,
          })}
          min={min}
          max={max}
          step={step}
          className={`
            w-full px-3 py-2 border rounded-md
            ${prefix ? 'pl-10' : ''}
            ${suffix ? 'pr-10' : ''}
            ${error ? 'border-red-500 focus:ring-red-500 focus:border-red-500' : 'border-gray-300 focus:ring-blue-500 focus:border-blue-500'}
            ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}
            focus:outline-none focus:ring-2
            transition-colors
          `}
          aria-invalid={!!error}
          aria-describedby={error ? `${name}-error` : helpText ? `${name}-help` : undefined}
        />

        {suffix && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-400">
            {suffix}
          </div>
        )}
      </div>

      {helpText && !error && (
        <p id={`${name}-help`} className="mt-1 text-sm text-gray-500">
          {helpText}
        </p>
      )}

      {error && (
        <p id={`${name}-error`} className="mt-1 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};
