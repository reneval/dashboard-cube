import React, { useEffect, useMemo, useState } from 'react';
import type { Widget } from '@dashboard/core';
import { useFormContext } from 'react-hook-form';
import { getMetaForWidget, type UIFieldSpec, type UIMappingFieldSpec, type UIPrimitiveFieldSpec } from '../../../services/widgets/configMeta';
import type { DatasetSchema } from '../../../services/widgets/types';
import { FieldPicker, type FieldOption } from '../shared/FieldPicker';
import { Toggle } from '../shared/Toggle';
import { NumberInput } from '../shared/NumberInput';
import { Select } from '../shared/Select';
import { Input } from '../shared/Input';
import { useSchemaMetadata } from '../../../hooks/useSchemaMetadata';

interface GeneratedConfigFieldsProps {
  widget: Widget;
  schema: DatasetSchema | null;
}

// Utility to safely get/set nested values by path (e.g., 'visualization.mapping.xAxis')
function getPath<T = any>(obj: any, path: string): T | undefined {
  return path.split('.').reduce((acc, key) => (acc ? acc[key] : undefined), obj);
}

function setPath(obj: any, path: string, value: any): any {
  const keys = path.split('.');
  const last = keys.pop()!;
  let cur = obj;
  for (const k of keys) {
    if (!cur[k]) cur[k] = {};
    cur = cur[k];
  }
  cur[last] = value;
  return obj;
}

function fieldOptionsFromSchema(schema: DatasetSchema | null, from: UIMappingFieldSpec['from']): FieldOption[] {
  const allowed = Array.isArray(from) ? from : [from];
  const opts: FieldOption[] = [];
  if (!schema) return opts;

  const addFields = (list: Array<{ name: string; title?: string; type?: string }>, type: FieldOption['type']) => {
    list.forEach((f) => opts.push({ name: f.name, title: f.title, type }));
  };

  if (allowed.includes('dimension') || allowed.includes('any')) addFields(schema.dimensions, 'dimension');
  if (allowed.includes('measure') || allowed.includes('any')) addFields(schema.measures, 'measure');
  if (allowed.includes('time')) {
    const timeDims = schema.dimensions.filter((d) => d.type === 'time');
    timeDims.forEach((f) => opts.push({ name: f.name, title: f.title, type: 'time' }));
  }
  return opts;
}

export const GeneratedConfigFields: React.FC<GeneratedConfigFieldsProps> = ({ widget, schema }) => {
  const meta = getMetaForWidget(widget);
  const form = useFormContext();
  const values = form.getValues();
  const [localSchema, setLocalSchema] = useState<DatasetSchema | null>(schema || null);
  const { getCube } = useSchemaMetadata();

  // Load schema automatically if not provided
  useEffect(() => {
    let mounted = true;
    async function load() {
      if (schema) return; // use provided schema
      const cubeName = widget.query?.cube;
      if (!cubeName) return;
      const cube = await getCube(cubeName);
      if (!mounted) return;
      if (!cube) return;
      setLocalSchema({
        name: cube.name,
        dimensions: cube.dimensions.map((d) => ({ name: d.name, title: d.title, type: d.type })),
        measures: cube.measures.map((m) => ({ name: m.name, title: m.title, type: m.type, aggType: m.aggType })),
      });
    }
    load();
    return () => { mounted = false; };
  }, [schema, widget.query?.cube, getCube]);

  if (!meta) {
    return (
      <div className="text-sm text-muted-foreground">No auto-generated configuration available for {widget.visualization?.chartType || widget.type}.</div>
    );
  }

  const renderField = (spec: UIFieldSpec) => {
    // Skip conditionally
    if (spec.when && !spec.when(widget)) return null;

    const fullPath = `visualization.${spec.key}`; // always root at visualization
    const value = getPath(values, fullPath);

    if (spec.control === 'field' || spec.control === 'multifield') {
      const mappingSpec = spec as UIMappingFieldSpec;
      const options = fieldOptionsFromSchema(localSchema, mappingSpec.from);

      if (spec.control === 'field') {
        return (
          <div className="space-y-1" key={spec.key}>
            <label className="text-sm font-medium text-foreground">{spec.label}</label>
            <FieldPicker
              value={value || ''}
              onChange={(v) => form.setValue(fullPath, v, { shouldDirty: true, shouldValidate: true })}
              fields={options}
              placeholder={`Select ${spec.label}`}
              error={Boolean(spec.required && !value)}
            />
            {spec.helpText && <p className="text-xs text-muted-foreground">{spec.helpText}</p>}
          </div>
        );
      }

      // multifield -> string[] stored
      const selected: string[] = Array.isArray(value) ? value : (value ? [value] : []);
      return (
        <div className="space-y-1" key={spec.key}>
          <label className="text-sm font-medium text-foreground">{spec.label}</label>
          <div className="grid grid-cols-2 gap-2">
            {options.map((opt) => {
              const checked = selected.includes(opt.name);
              return (
                <label key={opt.name} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...selected, opt.name]
                        : selected.filter((s) => s !== opt.name);
                      form.setValue(fullPath, next, { shouldDirty: true, shouldValidate: true });
                    }}
                  />
                  <span>{opt.title || opt.name}</span>
                </label>
              );
            })}
          </div>
          {spec.helpText && <p className="text-xs text-muted-foreground">{spec.helpText}</p>}
        </div>
      );
    }

    // Primitive controls
    const prim = spec as UIPrimitiveFieldSpec;
    if (prim.control === 'boolean') {
      return (
        <div className="flex items-center justify-between" key={spec.key}>
          <div>
            <div className="text-sm font-medium text-foreground">{spec.label}</div>
            {spec.helpText && <div className="text-xs text-muted-foreground">{spec.helpText}</div>}
          </div>
          <Toggle
            checked={Boolean(value)}
            onChange={(v) => form.setValue(fullPath, v, { shouldDirty: true })}
          />
        </div>
      );
    }

    if (prim.control === 'number') {
      return (
        <NumberInput
          key={spec.key}
          label={spec.label}
          value={typeof value === 'number' ? value : undefined}
          onChange={(v) => form.setValue(fullPath, v, { shouldDirty: true, shouldValidate: true })}
          min={prim.min}
          max={prim.max}
          step={prim.step}
          helpText={spec.helpText}
        />
      );
    }

    if (prim.control === 'string') {
      return (
        <Input
          key={spec.key}
          label={spec.label}
          value={typeof value === 'string' ? value : ''}
          onChange={(v) => form.setValue(fullPath, v, { shouldDirty: true })}
          placeholder={spec.helpText}
        />
      );
    }

    if (prim.control === 'select') {
      const options = typeof prim.options === 'function' ? prim.options(localSchema, widget) : (prim.options || []);
      return (
        <Select
          key={spec.key}
          label={spec.label}
          value={value as any}
          onChange={(v) => form.setValue(fullPath, v, { shouldDirty: true })}
          options={options.map((o) => ({ label: o.label, value: String(o.value) }))}
          placeholder={spec.helpText}
        />
      );
    }

    return null;
  };

  return (
    <div className="space-y-6">
      {meta.sections.map((section) => (
        <section key={section.id} className="space-y-3">
          <h4 className="text-sm font-semibold text-foreground">{section.label}</h4>
          <div className="space-y-3">
            {section.fields.map((f) => renderField(f))}
          </div>
        </section>
      ))}
    </div>
  );
};
