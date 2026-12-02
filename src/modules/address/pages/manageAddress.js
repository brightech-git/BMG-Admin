// Store (origin) addresses: cards on the page, add / edit in a right-side drawer.
import { useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import {
    Building2, CircleCheck, Flag, Hash, Home, Landmark, MapPin, MapPinned, Pencil, Phone, Plus, RotateCcw, Save,
    Trash2, TriangleAlert, User, X,
} from 'lucide-react';
import { useAddressQuery } from '../hooks/useAddressQuery';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Modal } from '../../../components/ui/Modal';
import { Toast } from '../../../components/ui/Toast';
import {
    FormAlert, FormField, FormPage, FormSection, FormShell, TextArea, TextInput, ToggleField, useEnterToNext,
} from '../../../components/form';

const FORM_ID = 'address-form';

const EMPTY = {
    name: '',
    phone: '',
    alternatePhone: '',
    addressLine1: '',
    addressLine2: '',
    pincode: '',
    city: '',
    state: '',
    country: 'India',
    isDefault: false,
};

const digits = (v, max) => String(v || '').replace(/\D/g, '').slice(0, max);
const str = (v) => (v == null ? '' : String(v));

const validate = (f) => {
    const e = {};
    if (!f.name.trim()) e.name = 'Enter The Full Name.';
    if (!/^\d{10}$/.test(f.phone)) e.phone = 'Enter A 10-Digit Phone Number.';
    if (f.alternatePhone && !/^\d{10}$/.test(f.alternatePhone)) e.alternatePhone = 'Enter A 10-Digit Number Or Leave It Empty.';
    if (!f.addressLine1.trim()) e.addressLine1 = 'Enter Address Line 1.';
    if (!/^\d{6}$/.test(f.pincode)) e.pincode = 'Enter A 6-Digit Pincode.';
    if (!f.city.trim()) e.city = 'Enter The City.';
    if (!f.state.trim()) e.state = 'Enter The State.';
    if (!f.country.trim()) e.country = 'Enter The Country.';
    return e;
};

const AddressCard = ({ address, onEdit, onDelete, deleting }) => (
    <article
        className={
            'flex flex-col rounded-2xl border border-solid bg-surface shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition ' +
            (address.isDefault ? 'border-[var(--primary-color)]' : 'border-border')
        }
    >
        <div className="flex items-start justify-between gap-2 px-[16px] pt-[14px]">
            <div className="flex min-w-0 items-center gap-2.5">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary-color)]">
                    <User className="h-4 w-4" />
                </span>
                <h3 className="m-0 truncate text-sm font-semibold text-primaryText" title={address.name}>
                    {address.name}
                </h3>
            </div>
            {address.isDefault && (
                <Badge tone="success">
                    <CircleCheck className="h-3 w-3" /> Default
                </Badge>
            )}
        </div>

        <div className="grid flex-1 gap-1.5 px-[16px] py-[12px] text-xs text-secondaryText">
            <p className="m-0 flex gap-2">
                <MapPin className="mt-px h-3.5 w-3.5 shrink-0 text-mutedText" />
                <span>
                    {address.addressLine1}
                    {address.addressLine2 && `, ${address.addressLine2}`}
                    <br />
                    {[address.city, address.state].filter(Boolean).join(', ')}
                    <br />
                    {[address.country, address.pincode].filter(Boolean).join(' - ')}
                </span>
            </p>
            <p className="m-0 flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 shrink-0 text-mutedText" />
                <span>
                    {address.phone}
                    {address.alternatePhone && ` · ${address.alternatePhone}`}
                </span>
            </p>
        </div>

        <div className="flex justify-end gap-1 border-0 border-t border-solid border-border px-[12px] py-2">
            <Button variant="ghost" size="xs" onClick={() => onEdit(address)} icon={<Pencil className="h-3.5 w-3.5" />}>
                Edit
            </Button>
            <Button variant="danger-ghost" size="xs" onClick={() => onDelete(address)} disabled={deleting} icon={<Trash2 className="h-3.5 w-3.5" />}>
                Delete
            </Button>
        </div>
    </article>
);

const ManageAddress = () => {
    const { useGetAllAddresses, useAddAddress, useUpdateAddress, useDeleteAddress } = useAddressQuery();
    const { data: addresses, isLoading, isError, refetch } = useGetAllAddresses();
    const addAddressMutation = useAddAddress();
    const updateAddressMutation = useUpdateAddress();
    const deleteAddressMutation = useDeleteAddress();
    const enterNav = useEnterToNext();

    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null); // the address being edited, or null for a new one
    const [formData, setFormData] = useState(EMPTY);
    const [formErrors, setFormErrors] = useState({});
    const [formError, setFormError] = useState('');
    const [toDelete, setToDelete] = useState(null);
    const [toast, setToast] = useState(null);

    const list = useMemo(() => {
        const arr = Array.isArray(addresses) ? addresses : Array.isArray(addresses?.data) ? addresses.data : [];
        // Default address first.
        return [...arr].sort((a, b) => Number(!!b.isDefault) - Number(!!a.isDefault));
    }, [addresses]);

    const isSaving = addAddressMutation.isPending || updateAddressMutation.isPending;
    const isEdit = !!editing;

    const toForm = (a) => ({
        ...EMPTY,
        ...a,
        name: str(a?.name),
        phone: digits(a?.phone, 10),
        alternatePhone: digits(a?.alternatePhone, 10),
        addressLine1: str(a?.addressLine1),
        addressLine2: str(a?.addressLine2),
        pincode: digits(a?.pincode, 6),
        city: str(a?.city),
        state: str(a?.state),
        country: str(a?.country),
        isDefault: !!a?.isDefault,
    });

    const openForm = (address = null) => {
        setEditing(address);
        setFormData(address ? toForm(address) : { ...EMPTY, isDefault: list.length === 0 });
        setFormErrors({});
        setFormError('');
        setOpen(true);
    };

    const closeForm = () => {
        if (isSaving) return;
        setOpen(false);
    };

    const setField = (name, value) => {
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (formErrors[name]) setFormErrors((prev) => ({ ...prev, [name]: undefined }));
    };

    const handleSubmit = async (e) => {
        e?.preventDefault?.();
        setFormError('');
        const errors = validate(formData);
        setFormErrors(errors);
        const firstBad = Object.keys(errors)[0];
        if (firstBad) {
            setFormError('Please Fix The Highlighted Fields.');
            document.getElementById(`addr-${firstBad}`)?.focus();
            return;
        }
        try {
            if (isEdit) {
                await updateAddressMutation.mutateAsync({ id: editing.id, updatedAddress: formData });
                setToast({ type: 'success', message: 'Address Updated.' });
            } else {
                await addAddressMutation.mutateAsync({ address: formData });
                setToast({ type: 'success', message: 'Address Added.' });
            }
            setOpen(false);
        } catch (err) {
            setFormError(typeof err?.message === 'string' && err.message !== '[object Object]' ? err.message : 'Could Not Save The Address. Please Try Again.');
        }
    };

    const confirmDelete = async () => {
        if (!toDelete) return;
        try {
            await deleteAddressMutation.mutateAsync({ id: toDelete.id });
            setToast({ type: 'success', message: `Address For ${toDelete.name} Deleted.` });
        } catch {
            setToast({ type: 'error', message: 'Could Not Delete The Address. Please Try Again.' });
        }
        setToDelete(null);
    };

    const field = (name, label, props = {}, opts = {}) => (
        <FormField label={label} htmlFor={`addr-${name}`} required={opts.required} error={formErrors[name]} hint={opts.hint} className={opts.className}>
            {opts.textarea ? (
                <TextArea
                    id={`addr-${name}`}
                    rows={2}
                    value={formData[name]}
                    onChange={(e) => setField(name, e.target.value)}
                    invalid={!!formErrors[name]}
                    disabled={isSaving}
                    className="resize-none"
                    {...props}
                />
            ) : (
                <TextInput
                    id={`addr-${name}`}
                    value={formData[name]}
                    onChange={(e) => setField(name, opts.digits ? digits(e.target.value, opts.digits) : e.target.value)}
                    invalid={!!formErrors[name]}
                    disabled={isSaving}
                    {...(opts.digits ? { inputMode: 'numeric', maxLength: opts.digits } : {})}
                    {...props}
                />
            )}
        </FormField>
    );

    return (
        <FormPage
            title="Manage Addresses"
            subtitle="The Store Addresses Your Orders Ship From. The Default One Is Also Printed On Reports."
            icon={MapPinned}
            badge={<Badge tone="primary">{list.length} {list.length === 1 ? 'Address' : 'Addresses'}</Badge>}
            actions={
                <Button size="sm" onClick={() => openForm()} icon={<Plus className="h-4 w-4" />}>
                    Add Address
                </Button>
            }
            className="!max-w-none"
        >
            <AnimatePresence>{toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}</AnimatePresence>

            {isLoading ? (
                <div className="grid gap-[12px] sm:grid-cols-2 xl:grid-cols-3">
                    {[0, 1, 2].map((i) => (
                        <div key={i} className="h-[178px] animate-pulse rounded-2xl border border-border bg-surface-muted" />
                    ))}
                </div>
            ) : isError ? (
                <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-surface px-[16px] py-12 text-center">
                    <TriangleAlert className="h-6 w-6 text-[var(--error-color)]" />
                    <p className="m-0 text-sm font-semibold text-primaryText">Could Not Load The Addresses</p>
                    <Button variant="outline" size="sm" onClick={() => refetch()}>
                        Try Again
                    </Button>
                </div>
            ) : list.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-surface px-[16px] py-12 text-center">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-surface-muted text-mutedText">
                        <Home className="h-5 w-5" />
                    </span>
                    <p className="m-0 text-sm font-semibold text-primaryText">No Addresses Yet</p>
                    <p className="m-0 text-xs text-mutedText">Add The Store Address Your Orders Ship From.</p>
                    <Button size="sm" className="mt-1" onClick={() => openForm()} icon={<Plus className="h-4 w-4" />}>
                        Add Your First Address
                    </Button>
                </div>
            ) : (
                <div className="grid gap-[12px] sm:grid-cols-2 xl:grid-cols-3">
                    {list.map((a) => (
                        <AddressCard key={a.id} address={a} onEdit={openForm} onDelete={setToDelete} deleting={deleteAddressMutation.isPending} />
                    ))}
                </div>
            )}

            <FormShell
                variant="drawer"
                open={open}
                onClose={closeForm}
                busy={isSaving}
                size="md"
                title={isEdit ? 'Edit Address' : 'Add Address'}
                subtitle={isEdit ? `Editing ${editing?.name || 'Address'}` : 'Fill In The Store Address.'}
                formId={FORM_ID}
                onSubmit={handleSubmit}
                onKeyDown={enterNav}
                left={
                    <>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                setFormData(editing ? toForm(editing) : EMPTY);
                                setFormErrors({});
                                setFormError('');
                            }}
                            disabled={isSaving}
                            icon={<RotateCcw className="h-3.5 w-3.5" />}
                        >
                            Reset
                        </Button>
                        <Button variant="ghost" size="sm" onClick={closeForm} disabled={isSaving} icon={<X className="h-3.5 w-3.5" />}>
                            Cancel
                        </Button>
                    </>
                }
                submit={
                    <Button type="submit" form={FORM_ID} size="sm" loading={isSaving} icon={<Save className="h-4 w-4" />}>
                        {isSaving ? 'Saving…' : isEdit ? 'Update Address' : 'Save Address'}
                    </Button>
                }
            >
                {formError && (
                    <FormAlert type="error" onClose={() => setFormError('')}>
                        {formError}
                    </FormAlert>
                )}

                <FormSection icon={User} title="Contact" subtitle="Who To Call At This Address.">
                    {field('name', 'Full Name', { icon: User, autoFocus: true, placeholder: 'E.g. BMG Jewellers' }, { required: true })}
                    <div className="grid gap-[12px] sm:grid-cols-2">
                        {field('phone', 'Phone Number', { icon: Phone, placeholder: '10-Digit Number', type: 'tel' }, { required: true, digits: 10 })}
                        {field('alternatePhone', 'Alternate Phone', { icon: Phone, placeholder: 'Optional', type: 'tel' }, { digits: 10 })}
                    </div>
                </FormSection>

                <FormSection icon={MapPin} title="Address" subtitle="Ctrl+Enter Moves On From The Address Boxes.">
                    {field('addressLine1', 'Address Line 1', { placeholder: 'Door No, Street' }, { required: true, textarea: true })}
                    {field('addressLine2', 'Address Line 2', { placeholder: 'Area, Landmark (Optional)', rows: 1 }, { textarea: true })}
                    <div className="grid gap-[12px] sm:grid-cols-2">
                        {field('pincode', 'Pincode', { icon: Hash, placeholder: '6-Digit Pincode' }, { required: true, digits: 6 })}
                        {field('city', 'City', { icon: Building2, placeholder: 'E.g. Chennai' }, { required: true })}
                        {field('state', 'State', { icon: Landmark, placeholder: 'E.g. Tamil Nadu' }, { required: true })}
                        {field('country', 'Country', { icon: Flag, placeholder: 'E.g. India' }, { required: true })}
                    </div>
                    <ToggleField
                        label="Default Address"
                        description="Used For Shipping And Printed On Reports."
                        checked={formData.isDefault}
                        onChange={(v) => setField('isDefault', v)}
                        disabled={isSaving}
                    />
                </FormSection>
            </FormShell>

            <Modal
                open={!!toDelete}
                onClose={() => !deleteAddressMutation.isPending && setToDelete(null)}
                dismissible={!deleteAddressMutation.isPending}
                size="sm"
                title="Delete This Address?"
                footer={
                    <div className="flex w-full justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => setToDelete(null)} disabled={deleteAddressMutation.isPending}>
                            Cancel
                        </Button>
                        <Button variant="danger" size="sm" autoFocus loading={deleteAddressMutation.isPending} onClick={confirmDelete} icon={<Trash2 className="h-3.5 w-3.5" />}>
                            Delete
                        </Button>
                    </div>
                }
            >
                <p className="m-0 text-sm text-primaryText">{toDelete?.name}</p>
                <p className="m-0 mt-0.5 text-xs text-secondaryText">
                    {[toDelete?.addressLine1, toDelete?.city, toDelete?.pincode].filter(Boolean).join(', ')}
                </p>
                <p className="m-0 mt-2 text-xs text-mutedText">
                    {toDelete?.isDefault ? 'This Is The Default Address. Set Another One As Default Afterwards.' : 'This Cannot Be Undone.'}
                </p>
            </Modal>
        </FormPage>
    );
};

export default ManageAddress;
