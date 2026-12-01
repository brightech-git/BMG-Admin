import React, { useContext, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MyContext } from '../context/theme/themeContext';
import { useAuth } from '../context/auth/authContext';
import LoginPage from '../modules/auth/pages/loginPage';
import NewAdminHeader from '../components/layout/Header';
import AppSidebar from '../modules/scheme/components/AppSideBar';
import DashboardPage from '../modules/scheme/pages/SchemeDashboard';
import SchemeSliderTable from '../modules/scheme/pages/banner/manageSliderBanner';
import AddAppSliderBanner from '../modules/scheme/pages/banner/AddSliderBanner';
import AddSchemeBanner from '../modules/scheme/pages/banner/AddSchemeBanner';
import SchemeBannerTable from '../modules/scheme/pages/banner/manageSchemeBanner';
import ManageOnBoard from '../modules/scheme/pages/banner/ManageOnBoard';
import UpdateOnBoard from '../modules/scheme/pages/banner/UpdateOnBoard';
import TemplateNotifications from '../modules/scheme/pages/notification/ManageNotification';
import ManageScheme from '../modules/scheme/pages/schemeBanner/manageScheme';
import AddSchemeDetails from '../modules/scheme/pages/schemeBanner/AddScheme';
import Redemption from '../modules/scheme/pages/redemption/RedemptionPage';
import ManageUsers from '../modules/scheme/pages/users/manageUsers';
import EntrolledUsers from '../modules/scheme/pages/scheme/EntrolledUsers';
import FilterUsers from '../modules/scheme/pages/users/filterUsers';
const AdminRoutes = () => {
    const { isSidebarOpen, setIsSidebarOpen, themeMode } = useContext(MyContext);
    const { authToken } = useAuth();
    const allowedRoles = ['ROLE_ADMIN', 'ROLE_EMPLOYEE'];


    useEffect(() => {
        document.body.classList.remove('dark', 'light');
        document.body.classList.add(themeMode);
    }, [themeMode]);

    if (!authToken) {
        return (
            <Routes>
                <Route path="login" element={<LoginPage />} />
                <Route path="*" element={<Navigate to="/admin/login" replace />} />
            </Routes>
        );
    }
  

    return (
        <div>
   
            <NewAdminHeader
                toggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
                isSidebarOpen={isSidebarOpen}
            />
            <div >
                <AppSidebar
                    isOpen={isSidebarOpen}
                    toggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
                />
                <main className={`mt-[50px]  ml-[60px] `}>
                    <Routes>
                        <Route path='*' element={<DashboardPage />} />
                        <Route path='dashboard' element={<DashboardPage />} />
                        <Route path='sliderbanner/manage' element={<SchemeSliderTable />} />
                        <Route path='sliderbanner/add' element={<AddAppSliderBanner />} />
                        <Route path='schemeBanner/manage' element={<SchemeBannerTable />} />
                        <Route path='schemeBanner/add' element={<AddSchemeBanner />} />
                        <Route path='onBoard/manage' element={<ManageOnBoard />} />
                        <Route path='onBoard/add' element={<UpdateOnBoard />} />
                        <Route path='notification/manage' element={<TemplateNotifications />} />
                        <Route path='scheme/manage' element={<ManageScheme />} />
                        <Route path='scheme/add' element={<AddSchemeDetails />} />
                        <Route path='redemption/centre' element={<Redemption />} />
                        <Route path='scheme/users' element={<ManageUsers />} />
                        <Route path='scheme/filter' element={<FilterUsers />} />
                        <Route path='enrolledUsers/manage' element={<EntrolledUsers />} />

                    </Routes>
                </main>
            </div>
        </div>
    );
};

export default AdminRoutes;