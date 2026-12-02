// Add / edit filter content as a full page: /admin/filter/add (edit via location.state { mode: 'edit', filterData }).
// The same form opens in a drawer from Manage Filter Content.
import { useLocation, useNavigate } from 'react-router-dom';
import FilterContentForm from '../components/FilterContentForm';

const AddFilterContent = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const state = location.state || {};
    const initialData = state.mode === 'edit' ? state.filterData || null : null;

    return (
        <FilterContentForm
            variant="page"
            initialData={initialData}
            onClose={() => navigate(-1)}
            onSaved={() => {
                // After an edit go back to the list; after an add stay here for the next value.
                if (initialData) setTimeout(() => navigate(-1), 700);
            }}
        />
    );
};

export default AddFilterContent;
