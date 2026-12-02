import React, { useContext, useEffect ,useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MyContext } from '../context/theme/themeContext';
import { useAuth } from '../context/auth/authContext';
import ProtectedRoute from './ProtectedRoute';
import LoginPage from '../modules/auth/pages/loginPage';
import Sidebar from '../components/layout/Sidebar';
import HomeGate from '../modules/home/HomeGate';
import KeyboardShortcuts from '../shortcuts/KeyboardShortcuts';
import EmployeeProfile from '../modules/profile/pages/EmployeeProfilePage';
import ManageProduct from '../modules/products/pages/manageProducts';
import AddVideos from '../modules/videos/pages/addVideo';
import ManageVideos from '../modules/videos/pages/ManageVideos';
import AddRates from '../modules/rates/pages/addRates';
import ManageRates from '../modules/rates/pages/manageRates';

import ManageUserMaster from '../modules/roles/pages/UserMaster';
import UserDetails from '../modules/dashboard/pages/userDetails';
import NewAdminHeader from '../components/layout/Header';


import AddBanner from '../modules/banners/pages/add/AddBanners';
import AddCategoryPage from '../modules/categories/pages/AddHeader';
import ManageCategoriesPage from '../modules/categories/pages/ManageCategoriesPage';
import AddOccasionBanner from '../modules/banners/pages/add/AddOccasionBanner';
import AddOfferBanner from '../modules/banners/pages/add/AddOfferBanner';
import AddCategoryBanner from '../modules/banners/pages/add/AddCategoryBanner';
import AddBugetBanner from '../modules/banners/pages/add/AddBanners';
import AddFestivalBanner from '../modules/banners/pages/add/addFestivalBanner';
import AddBreadCrumbBanner from '../modules/banners/pages/add/AddBreadCrumbsBanner';

import ManageBanners from '../modules/banners/pages/manage/ManageBanners';
import ManageOccasionBanner from '../modules/banners/pages/manage/manageOccasionBanner';
import ManageOfferBanner from '../modules/banners/pages/manage/manageOfferBanner';
import ManageFestivalBanner from '../modules/banners/pages/manage/manageFestivalBanner';
import ManageBudgetBanner from '../modules/banners/pages/manage/ManageBanners';
import ManageCategoryBanner from '../modules/banners/pages/manage/manageCategoryBanner';
import ManageBreadCrumbBanner from '../modules/banners/pages/manage/manageBreadCrumbBanner';
import ManageAddress from '../modules/address/pages/manageAddress';

import ManageSingleProduct from '../modules/products/pages/ManageSingleProduct';

import GlobalSnackbar from '../components/ui/GlobalSnackbar';
import ItemCategory from '../modules/categories/pages/AdditemCategory';
import ManageItemCategory from '../modules/categories/pages/manageItemCategory';
import UploadBestDesign from '../modules/banners/pages/add/UploadBestDesign';
import ManageBestDesignBanner from '../modules/banners/pages/manage/ManageBestDesignBanner';
import UploadFeatureDesign from '../modules/banners/pages/add/AddFeatureBanner';
import ManageFeaturedBanner from '../modules/banners/pages/manage/ManageFeaturedBanner';
import UploadLatestBanner from '../modules/banners/pages/add/AddLatestCollectionBanner';
import ManageLatestBanner from '../modules/banners/pages/manage/ManageLatestBanner';
import AddGenderBanner from '../modules/banners/pages/add/AddGenderBanner';
import ManageGenderBanner from '../modules/banners/pages/manage/ManageGenderBanner';
import AddImage from '../modules/products/pages/addImageProduct';


import NotificationTemplatePage from '../modules/notifications/pages/NotificationTemplatePage';
import FooterCategory from '../modules/categories/pages/ManageFooterCategory';
import AddFooterEntryPage from '../modules/categories/pages/AddFooterCategory';



import RefundOrdersManagement from '../modules/refunds/pages/RefundOrders';
import AllOrders from '../modules/orders/pages/AllOrders';
import TrackOrder from '../modules/orders/pages/TrackOrder';
import AllOrdersByStatus from '../modules/orders/pages/AllOrdersByStatus';
import OrdersByRange from '../modules/orders/pages/todayOrders';

/*-------------------------SETTINGS----------------------------*/
import AddBannerSetting from '../modules/settings/pages/banner/AddBannerSetting';
import AddFilterSetting from '../modules/settings/pages/filter/AddFilterSettings';

import ManageBannerSettings from '../modules/settings/pages/banner/ManageBannerSettings';


import ManageFilters from '../modules/settings/pages/filter/ManageFilterSettings';
import ManageFilterSettings from '../modules/settings/pages/filter/ManageFilterSettings';

import AddFilterContent from '../modules/filters/pages/AddFilter';
import ManageFilterContent from '../modules/filters/pages/ManageFilter';

import AddHeaderNav from '../modules/settings/pages/headerNav/AddHeaderNavKey';
import ManageHeaderNavKey from '../modules/settings/pages/headerNav/ManageHeaderKey';
import HeaderTreePage from '../modules/settings/pages/headerNav/HeaderTreePage';
import FooterTreePage from '../modules/categories/pages/FooterTreePage';
import ManageRoleMaster from '../modules/roles/pages/RoleMaster';
import RoleMapping from '../modules/roles/pages/RoleMapping';
import RoleTransactionPage from '../modules/roles/pages/RolePermission';
import RoleTransaction from '../modules/roles/pages/RoleTransaction';

import AddComboProducts from '../modules/settings/pages/combo/AddComboProducts';

import AdminLayout from './AdminLayout';
import ManageCombo from '../modules/settings/pages/combo/ManageComboProducts';
import PrinterSetup from '../modules/printing/pages/PrinterSetup';


const AdminRoutes = () => {
    const { isSidebarOpen, setIsSidebarOpen, themeMode } = useContext(MyContext);
    const { authToken , path } = useAuth();

    // Matches the sidebar's own breakpoint (768px and below is the drawer).
    const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 768);

    useEffect(() => {
        const checkScreenSize = () => setIsMobile(window.innerWidth <= 768);
        window.addEventListener('resize', checkScreenSize);
        return () => window.removeEventListener('resize', checkScreenSize);
    }, []);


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
            <GlobalSnackbar /> {/* only once in layout */}
            <KeyboardShortcuts />
            <NewAdminHeader
                toggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
                isSidebarOpen={isSidebarOpen}
            />
            <div>
                <Sidebar
                    isOpen={isSidebarOpen}
                    toggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
                />
                {/* Sidebar is 68px collapsed / 264px pinned open, plus 8px gaps each side */}
                <main
                    className="as-main mt-[65px] p-1 sm:p-2"
                    style={{ marginLeft: isMobile ? 0 : isSidebarOpen ? 280 : 84 }}
                >
                    {/* <main className={`${isSidebarOpen ? 'ml-[60px]' : 'ml-[60px]'} mt-[45px] p-2`}> */}
               

                        <Routes>
                            <Route element={<AdminLayout path={path} />} >
                                <Route path="/" element={<ProtectedRoute ><HomeGate /></ProtectedRoute>} />

                                {/*---------------------------PRODUCT MANAGEMENT------------------------*/}

                                <Route path="product/add" element={<ProtectedRoute ><AddImage /></ProtectedRoute>} />
                                <Route path="product/manage/single" element={<ProtectedRoute ><ManageSingleProduct /></ProtectedRoute>} />
                                <Route path="product/manage" element={<ProtectedRoute ><ManageProduct /></ProtectedRoute>} />


                                {/*---------------------------ADDRESS MANAGEMENT------------------------*/}

                                <Route path="address/manage" element={<ProtectedRoute ><ManageAddress /></ProtectedRoute>} />

                                {/*---------------------------ADD BANNER MANAGEMENT------------------------*/}



                                <Route path="breadcrumbbanner/add" element={<ProtectedRoute ><AddBreadCrumbBanner /></ProtectedRoute>} />
                                <Route path="festivalbanner/add" element={<ProtectedRoute ><AddFestivalBanner /></ProtectedRoute>} />
                                <Route path="categorybanner/add" element={<ProtectedRoute ><AddCategoryBanner /></ProtectedRoute>} />
                                <Route path="budgetbanner/add" element={<ProtectedRoute ><AddBugetBanner /></ProtectedRoute>} />
                                <Route path="occasionbanner/add" element={<ProtectedRoute ><AddOccasionBanner /></ProtectedRoute>} />
                                <Route path="offerbanner/add" element={<ProtectedRoute ><AddOfferBanner /></ProtectedRoute>} />
                                <Route path="banner/add" element={<ProtectedRoute ><AddBanner /></ProtectedRoute>} />
                                <Route path="bestbanner/add" element={<ProtectedRoute ><UploadBestDesign /></ProtectedRoute>} />
                                <Route path="featurebanner/add" element={<ProtectedRoute ><UploadFeatureDesign /></ProtectedRoute>} />
                                <Route path="latestbanner/add" element={<ProtectedRoute ><UploadLatestBanner /></ProtectedRoute>} />
                                <Route path="genderbanner/add" element={<ProtectedRoute ><AddGenderBanner /></ProtectedRoute>} />
                                <Route path="header/add" element={<ProtectedRoute ><AddCategoryPage /></ProtectedRoute>} />
                                <Route path="item-category/add" element={<ItemCategory />} />
                                <Route path='category/footer/add' element={<AddFooterEntryPage />} />


                                {/*---------------------------BANNER MANAGEMENT------------------------*/}


                                <Route path="genderbanner/manage" element={<ProtectedRoute ><ManageGenderBanner /></ProtectedRoute>} />
                                <Route path="manage/featurebanner" element={<ProtectedRoute ><ManageFeaturedBanner /></ProtectedRoute>} />
                                <Route path="latestbanner/manage" element={<ProtectedRoute > <ManageLatestBanner /> </ProtectedRoute>} />
                                <Route path="bestbanner/manage" element={<ProtectedRoute ><ManageBestDesignBanner /></ProtectedRoute>} />
                                <Route path="banner/manage" element={<ProtectedRoute ><ManageBanners /></ProtectedRoute>} />
                                <Route path="occasionbanner/manage" element={<ProtectedRoute ><ManageOccasionBanner /></ProtectedRoute>} />
                                <Route path="offerbanner/manage" element={<ProtectedRoute ><ManageOfferBanner /></ProtectedRoute>} />
                                <Route path="festivalbanner/manage" element={<ProtectedRoute ><ManageFestivalBanner /></ProtectedRoute>} />
                                {/* <Route path="banner/manage" element={<ProtectedRoute ><ManageBanners /></ProtectedRoute>} /> */}
                                <Route path="categorybanner/manage" element={<ProtectedRoute ><ManageCategoryBanner /></ProtectedRoute>} />
                                <Route path="breadcrumbbanner/manage" element={<ProtectedRoute ><ManageBreadCrumbBanner /></ProtectedRoute>} />
                                <Route path="header/manage" element={<ProtectedRoute ><ManageCategoriesPage /></ProtectedRoute>} />
                                <Route path="item-category/manage" element={< ManageItemCategory />} />
                                <Route path='category/footer/manage' element={<FooterCategory />} />

                                {/*---------------------------VIDEO MANAGEMENT------------------------*/}

                                <Route path="video/add" element={<ProtectedRoute ><AddVideos /></ProtectedRoute>} />
                                <Route path="video/manage" element={<ProtectedRoute ><ManageVideos /></ProtectedRoute>} />


                                {/*---------------------------RATE MANAGEMENT------------------------*/}

                                <Route path="rates/add" element={<ProtectedRoute ><AddRates /></ProtectedRoute>} />
                                <Route path="rates/manage" element={<ProtectedRoute ><ManageRates /></ProtectedRoute>} />

                                {/*---------------------------EMPLOYEE MANAGEMENT------------------------*/}

                                {/* <Route path="employee/add" element={<ProtectedRoute ><AddEmployee /></ProtectedRoute>} />
                                <Route path="employee/manage" element={<ProtectedRoute ><ManageEmployees /></ProtectedRoute>} /> */}

                                <Route path="master/user" element={<ManageUserMaster/>} />    
                                <Route path="master/role" element={<ManageRoleMaster/>} />    
                                <Route path="role/mapping" element={<RoleMapping />} />    
                                <Route path="role/permission" element={<RoleTransactionPage />} />
                                <Route path="role/transaction" element={<RoleTransaction />} />

                                {/*---------------------------BANNER MANAGEMENT------------------------*/}

                                <Route path="profile" element={<ProtectedRoute ><EmployeeProfile /></ProtectedRoute>} />

                                {/*---------------------------NOTIFICATION MANAGEMENT------------------------*/}

                                <Route path="/notification" element={<ProtectedRoute ><NotificationTemplatePage /></ProtectedRoute>} />


                                {/*---------------------------USER'S DETAIL------------------------*/}

                                <Route path="userDetails" element={<UserDetails />} />

                                

                                {/*---------------------------ORDERS TABLE------------------------*/}

                                <Route path="order/today" element={<OrdersByRange />} />
                                <Route path="AllOrderPage" element={<AllOrders />} />
                                <Route path='order/status/:orderStatus' element={<AllOrdersByStatus />} />
                                <Route path='order/refund/status/:orderStatus' element={<RefundOrdersManagement />} />
                                <Route path='track/order/:orderId' element={<TrackOrder />} />

                                {/*---------------------------SETTINGS------------------------*/}


                        {/*-    --------------------------MANAGE HEADER KEY SETTINGS------------------------*/}

                                <Route path='header/setting/add' element = {<ProtectedRoute > <AddHeaderNav /> </ProtectedRoute>} />
                                <Route path='header/setting/manage' element = {<ProtectedRoute > <ManageHeaderNavKey /> </ProtectedRoute>} />

                                {/*---------------------------HEADER / FOOTER TREE (nested navigation)------------------------*/}

                                <Route path='header/tree/manage' element = {<ProtectedRoute > <HeaderTreePage /> </ProtectedRoute>} />
                                <Route path='footer/tree/manage' element = {<ProtectedRoute > <FooterTreePage /> </ProtectedRoute>} />

                                <Route path="banner/setting/add" element={<ProtectedRoute ><AddBannerSetting /></ProtectedRoute>} />
                                <Route path="filter/setting/add" element={<ProtectedRoute ><AddFilterSetting /></ProtectedRoute>} />


                                {/*---------------------------MANAGE SETTINGS------------------------*/}

                                <Route path="banner/setting/manage" element={<ProtectedRoute ><ManageBannerSettings /></ProtectedRoute>} />
                                <Route path="filter/setting/manage" element={<ProtectedRoute ><ManageFilterSettings /></ProtectedRoute>} />


                                <Route path='combo/add' element={<AddComboProducts />} />
                                <Route path='combo/manage' element={<ManageCombo />} />
                                <Route path="printer/setup" element={<ProtectedRoute><PrinterSetup /></ProtectedRoute>} />

                                

                                {/*---------------------------FILTERS------------------------*/}
                                <Route path="filter/add" element={<ProtectedRoute ><AddFilterContent /></ProtectedRoute>} />
                                <Route path="filter/manage" element={<ProtectedRoute ><ManageFilterContent /></ProtectedRoute>} />

                                <Route path="*" element={<Navigate to="/admin" replace />} />

                                    
                            </Route>
                        </Routes>
                 
                </main>
            </div>
        </div>
    );
};

export default AdminRoutes;