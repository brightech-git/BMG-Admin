import './App.css';
import AppRoutes from './routes/appRoutes';

// React Query setup for data fetching and caching
import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';

// Global state/context providers for app-wide data
import { ProductProvider } from './modules/products/context/productContext';
import { MyContextProvider } from './context/theme/themeContext';
import MuiThemeBridge from './theme/MuiThemeBridge';
import { PageTitleProvider } from './context/pageTitle/PageTitleContext';
import { AuthProvider } from './context/auth/authContext';

// Toast notifications
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { FilterProvider } from './modules/products/context/FilterContext';
import { NewOrderProvider } from './context/snackbar/NewOrderContext';
import Snackbar from './components/ui/Snackbar';

function App() {
  const queryClient = new QueryClient(); // Initializes React Query client

  //localStorage.clear(); // ⚠️ Debugging tool (commented out)

  return (
    <div className="App">
      {/* React Query Provider */}
      <QueryClientProvider client={queryClient}>
        {/* Theme / UI Context */}
        <MyContextProvider>
          <MuiThemeBridge>
          {/* Product-related state */}
          <ProductProvider>
            {/* Page title context */}
            <PageTitleProvider>
              {/* Admin authentication context */}
              <AuthProvider>
                {/* Public user authentication context */}
           
                  <FilterProvider>
                    <NewOrderProvider>    
                        <Snackbar />           
                        <AppRoutes />
                    </NewOrderProvider>

                  </FilterProvider>
                  {/* Toast notifications */}
                  <ToastContainer position="top-center" autoClose={3000} />

       
              </AuthProvider>
            </PageTitleProvider>
          </ProductProvider>
          </MuiThemeBridge>
        </MyContextProvider>
      </QueryClientProvider>
    </div>
  );
}

export default App;
