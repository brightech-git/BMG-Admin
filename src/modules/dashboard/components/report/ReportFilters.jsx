import { useEffect, useState } from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import { Button } from '../../../../components/ui';
import { FilterBar, SearchInput, SelectInput, TextInput } from '../../../../components/form';


const ReportFilters = ({ fields, value, onApply, actions, className }) => {
    const [draft, setDraft] = useState(value);
    useEffect(() => setDraft(value), [value]);

    const set = (key, v) => setDraft((d) => ({ ...d, [key]: v }));
    const apply = (next = draft) => onApply(next);
    const empty = Object.fromEntries(fields.map((f) => [f.key, '']));
    const dirty = fields.some((f) => String(draft[f.key] ?? '') !== String(value[f.key] ?? ''));

    const chips = fields
        .filter((f) => String(value[f.key] ?? '') !== '')
        .map((f) => {
            const opt = f.options?.find((o) => String(o.value) === String(value[f.key]));
            return { key: f.key, label: `${f.label}: ${opt ? opt.label : value[f.key]}`, onRemove: () => apply({ ...value, [f.key]: '' }) };
        });

    return (
        <form
            className={className}
            onSubmit={(e) => {
                e.preventDefault();
                apply();
            }}
        >
            <FilterBar
                chips={chips}
                onClear={chips.length ? () => apply({ ...value, ...empty }) : undefined}
                actions={
                    <>
                        <Button type="submit" size="sm" variant={dirty ? 'primary' : 'outline'} icon={<Filter className="h-3.5 w-3.5" />}>
                            Apply
                        </Button>
                        {dirty && (
                            <Button size="sm" variant="ghost" icon={<RotateCcw className="h-3.5 w-3.5" />} onClick={() => setDraft(value)}>
                                Undo
                            </Button>
                        )}
                        {actions}
                    </>
                }
            >
                {fields.map((f) => {
                    const v = draft[f.key] ?? '';
                    if (f.type === 'search') {
                        return <SearchInput key={f.key} className={f.width || 'sm:w-64'} value={v} placeholder={f.label} onChange={(x) => set(f.key, x)} onClear={() => apply({ ...draft, [f.key]: '' })} />;
                    }
                    if (f.type === 'select') {
                        return (
                            <SelectInput
                                key={f.key}
                                className={f.width || 'sm:w-44'}
                                value={v}
                                placeholder={f.placeholder ?? `All ${f.label}`}
                                options={f.options}
                                onChange={(x) => apply({ ...draft, [f.key]: x })}
                                aria-label={f.label}
                            />
                        );
                    }
                    return (
                        <div key={f.key} className={f.width || 'sm:w-36'}>
                            <TextInput
                                type={f.type === 'number' ? 'number' : 'text'}
                                min={f.type === 'number' ? 0 : undefined}
                                inputMode={f.type === 'number' ? 'numeric' : undefined}
                                value={v}
                                placeholder={f.label}
                                aria-label={f.label}
                                onChange={(e) => set(f.key, e.target.value)}
                            />
                        </div>
                    );
                })}
            </FilterBar>
        </form>
    );
};

export default ReportFilters;
