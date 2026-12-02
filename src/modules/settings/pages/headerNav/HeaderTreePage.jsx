import NavigationTreeMaster from "../../../../components/shared/NavigationTreeMaster";
import {
    useGetAllHeaders,
    useCreateHeader,
    useUpdateHeader,
    useDeleteHeader,
} from "../../../../hooks/useNavigationTree";

const HeaderTreePage = () => (
    <NavigationTreeMaster
        title="Header Management"
        description="Build And Manage The Website's Header Menus"
        useGetAll={useGetAllHeaders}
        useCreate={useCreateHeader}
        useUpdate={useUpdateHeader}
        useDelete={useDeleteHeader}
    />
);

export default HeaderTreePage;
