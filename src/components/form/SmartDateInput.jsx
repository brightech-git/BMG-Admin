import { DatePicker } from './DatePicker';

/**
 * Older name kept for existing screens. Takes yyyy-mm-dd or dd-mm-yyyy, returns yyyy-mm-dd.
 * prevDisable stops past dates being picked.
 */
const SmartDateInput = ({ value, onChange, label, prevDisable = false, onClickOpen = () => {} }) => (
    <div className="flex w-full max-w-xs flex-col gap-1.5">
        {label && <label className="m-0 text-xs font-medium text-secondaryText">{label}</label>}
        <DatePicker value={value} onChange={(v) => v && onChange?.(v)} min={prevDisable ? new Date() : undefined} onOpen={onClickOpen} />
    </div>
);

export default SmartDateInput;
