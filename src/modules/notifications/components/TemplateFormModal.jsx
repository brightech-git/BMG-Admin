// Create / edit a notification template, in a right-side drawer.
//   <TemplateFormModal open={open} editData={row | null} onClose={…} onSuccess={…} tempCollection={allTemplates} />
// The file keeps its old name so existing imports work; it is a drawer now, not a modal.
import { useEffect, useMemo, useState } from "react";
import { BellRing, CalendarClock, Clock, ImageIcon, KeyRound, Link2, RotateCcw, Save, Type, Users, X } from "lucide-react";
import { useCreateTemplate, useUpdateTemplate } from "../hooks/useNotificationTemplates";
import { toApiDate } from "../../../utils/format/date";
import { Button } from "../../../components/ui/Button";
import {
    DatePicker, FormAlert, FormField, FormSection, FormShell, ImageInput, TextArea, TextInput, ToggleField, useEnterToNext,
} from "../../../components/form";

const FORM_ID = "notification-template-form";
const MAX_IMAGE_KB = 1024;

const normalizeTempKey = (key) => (key || "").toLowerCase().trim().replace(/\s+/g, "-");
const pad2 = (n) => String(n).padStart(2, "0");

// "2026-12-02 15:45:00" or "2026-12-02T15:45:00" -> { date: "2026-12-02", time: "15:45" }
const splitSchedule = (value) => {
    if (!value || typeof value !== "string") return { date: "", time: "" };
    const m = value.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/);
    return m ? { date: m[1], time: m[2] } : { date: "", time: "" };
};

const imagePathOf = (data) => (Array.isArray(data?.ImageUrl) ? data.ImageUrl[0] : data?.ImageUrl) || null;

const TemplateFormModal = ({ open = true, editData, onClose, onSuccess, tempCollection = [] }) => {
    const isEdit = !!editData;
    const enterNav = useEnterToNext();

    const createMutation = useCreateTemplate();
    const updateMutation = useUpdateTemplate(editData?.Id);
    const isSaving = createMutation.isPending || updateMutation.isPending;

    const [title, setTitle] = useState("");
    const [message, setMessage] = useState("");
    const [url, setUrl] = useState("");
    const [tempKey, setTempKey] = useState("");
    const [singleUser, setSingleUser] = useState(false);
    const [image, setImage] = useState(null);
    const [scheduleDate, setScheduleDate] = useState("");
    const [scheduleTime, setScheduleTime] = useState("");
    const [error, setError] = useState("");

    const fill = (data) => {
        const s = splitSchedule(data?.ScheduledTime);
        setTitle(data?.Title || "");
        setMessage(data?.Message || "");
        setUrl(data?.Url || "");
        setTempKey(data?.Temp_Key || "");
        setSingleUser(!!data?.singleUser);
        setImage(null);
        setScheduleDate(s.date);
        setScheduleTime(s.time);
        setError("");
    };

    // Load the row (or clear the form) each time the drawer opens.
    useEffect(() => {
        if (open) fill(editData);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, editData]);

    const isDuplicateKey = useMemo(() => {
        const key = normalizeTempKey(tempKey);
        if (!key) return false;
        return tempCollection.some((item) => !(isEdit && item.Id === editData?.Id) && normalizeTempKey(item.Temp_Key) === key);
    }, [tempKey, tempCollection, isEdit, editData]);

    const today = toApiDate(new Date());
    const now = new Date();
    const minTime = scheduleDate === today ? `${pad2(now.getHours())}:${pad2(now.getMinutes())}` : undefined;
    const timeTooEarly = !!(minTime && scheduleTime && scheduleTime < minTime);

    const handleSubmit = (e) => {
        e?.preventDefault?.();
        if (isSaving) return;
        setError("");

        if (!title.trim()) return setError("Enter The Template Title.");
        if (!message.trim()) return setError("Enter The Notification Message.");
        if (!tempKey.trim()) return setError("Enter The Template Key.");
        if (isDuplicateKey) return setError("This Template Key Already Exists. Use A Unique Key.");
        if ((scheduleDate && !scheduleTime) || (!scheduleDate && scheduleTime)) return setError("Pick Both The Date And The Time To Schedule, Or Leave Both Empty.");
        if (timeTooEarly) return setError("The Scheduled Time Has Already Passed.");

        const formData = new FormData();
        formData.append("title", title.trim());
        formData.append("message", message.trim());
        formData.append("url", url.trim());
        formData.append("singleUser", singleUser);
        formData.append("tempKey", normalizeTempKey(tempKey));
        if (scheduleDate && scheduleTime) formData.append("scheduledTime", `${scheduleDate} ${scheduleTime}:00`);
        if (image) formData.append("image", image);

        (isEdit ? updateMutation : createMutation).mutate(formData, {
            onSuccess: () => onSuccess?.(),
            onError: (err) => setError(err?.response?.data?.message || err?.message || "Something Went Wrong. Please Try Again."),
        });
    };

    return (
        <FormShell
            variant="drawer"
            open={open}
            onClose={() => !isSaving && onClose?.()}
            busy={isSaving}
            size="md"
            title={isEdit ? "Edit Notification Template" : "Create Notification Template"}
            subtitle="The Message, Image And Who Gets It."
            formId={FORM_ID}
            onSubmit={handleSubmit}
            onKeyDown={enterNav}
            left={
                <>
                    <Button variant="outline" size="sm" onClick={() => fill(editData)} disabled={isSaving} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                        Reset
                    </Button>
                    <Button variant="ghost" size="sm" onClick={onClose} disabled={isSaving} icon={<X className="h-3.5 w-3.5" />}>
                        Cancel
                    </Button>
                </>
            }
            submit={
                <Button type="submit" form={FORM_ID} size="sm" loading={isSaving} icon={<Save className="h-4 w-4" />}>
                    {isSaving ? "Saving…" : isEdit ? "Update Template" : "Create Template"}
                </Button>
            }
        >
            {error && (
                <FormAlert type="error" onClose={() => setError("")}>
                    {error}
                </FormAlert>
            )}

            <FormSection icon={BellRing} title="Message" subtitle="What The Customer Sees In The Notification.">
                <FormField label="Template Title" htmlFor="nt-title" required>
                    <TextInput id="nt-title" icon={Type} autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="E.g. Gold Rate Dropped Today" disabled={isSaving} />
                </FormField>
                <FormField label="Notification Message" htmlFor="nt-msg" required hint={`${message.length} Characters. Ctrl+Enter Moves On.`}>
                    <TextArea id="nt-msg" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Type The Notification Message" disabled={isSaving} className="resize-none" />
                </FormField>
                <div className="grid gap-[12px] sm:grid-cols-2">
                    <FormField
                        label="Template Key"
                        htmlFor="nt-key"
                        required
                        error={isDuplicateKey ? "This Key Is Already Used." : undefined}
                        hint={tempKey ? `Saved As ${normalizeTempKey(tempKey)}` : "Unique. Spaces Become Dashes."}
                    >
                        <TextInput id="nt-key" icon={KeyRound} value={tempKey} onChange={(e) => setTempKey(e.target.value)} placeholder="E.g. rate-drop" disabled={isSaving} invalid={isDuplicateKey} autoComplete="off" spellCheck={false} />
                    </FormField>
                    <FormField label="Redirect URL" htmlFor="nt-url" hint="Opens When The Customer Taps It.">
                        <TextInput id="nt-url" icon={Link2} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com" disabled={isSaving} inputMode="url" />
                    </FormField>
                </div>
            </FormSection>

            <FormSection icon={Users} title="Delivery" subtitle="Who Gets It And When.">
                <ToggleField
                    label="Single User Only"
                    description={singleUser ? "Sent To One Customer At A Time (No Send To All)." : "Can Be Sent To All Customers."}
                    checked={singleUser}
                    onChange={setSingleUser}
                    disabled={isSaving}
                />
                <div className="grid gap-[12px] sm:grid-cols-2">
                    <FormField label="Schedule Date" htmlFor="nt-date" hint="Optional. Leave Empty To Send Manually.">
                        <DatePicker id="nt-date" value={scheduleDate} onChange={setScheduleDate} min={today} clearable disabled={isSaving} placeholder="Pick A Date" />
                    </FormField>
                    <FormField label="Schedule Time" htmlFor="nt-time" error={timeTooEarly ? "This Time Has Passed." : undefined}>
                        <TextInput id="nt-time" icon={Clock} type="time" value={scheduleTime} min={minTime} onChange={(e) => setScheduleTime(e.target.value)} disabled={isSaving} invalid={timeTooEarly} />
                    </FormField>
                </div>
                {scheduleDate && scheduleTime && !timeTooEarly && (
                    <p className="m-0 flex items-center gap-1.5 text-xs text-secondaryText">
                        <CalendarClock className="h-3.5 w-3.5 text-[var(--primary-color)]" />
                        Goes Out On {scheduleDate.split("-").reverse().join("-")} At {new Date(`2000-01-01T${scheduleTime}`).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }).toUpperCase()}
                    </p>
                )}
            </FormSection>

            <FormSection icon={ImageIcon} title="Image" subtitle="Paste A Copied Image, Drop A File, Or Choose One.">
                <ImageInput
                    label="Notification Image"
                    value={image}
                    existingUrl={isEdit ? imagePathOf(editData) : null}
                    onChange={setImage}
                    disabled={isSaving}
                    maxSizeKB={MAX_IMAGE_KB}
                    aspect="2 / 1"
                    hint={isEdit ? "Leave As It Is To Keep The Current Image." : "A Wide Image Around 1024 × 512 Works Best."}
                />
            </FormSection>
        </FormShell>
    );
};

export default TemplateFormModal;
