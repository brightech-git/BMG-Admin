import React, { useState, useEffect, useContext, useMemo } from 'react';
import { ArrowForward } from '@mui/icons-material';
import { Link, useNavigate } from 'react-router-dom';
import { useFilterItemsQuery } from '../hooks/useFilterItemsQuery';
import { useFilters } from '../context/FilterContext';
import { MyContext } from '../../../context/theme/themeContext';
import FilterSection from '../components/FilterSection';
import AdvancedTable from '../../../components/ui/ResponsiveTable';
import { IMAGE_BASE_URL } from '../../../utils/media';

// Helper to remove empty filters
const getActiveFilters = (filters) =>
    Object.fromEntries(Object.entries(filters).filter(([_, v]) => v !== '' && v !== undefined && v !== null));

// Construct image URLs
const constructImageUrls = (imagePath, baseUrl = IMAGE_BASE_URL) => {
    if (!imagePath) return [];
    try {
        const images = JSON.parse(imagePath);
        return images.map((img) => (img.startsWith('http') ? img : `${baseUrl}${img}`));
    } catch {
        return [];
    }
};

// Construct video URLs
const constructVideoUrls = (videoPath, baseUrl = IMAGE_BASE_URL) => {
    if (!videoPath) return [];
    try {
        const videos = JSON.parse(videoPath);
        return videos.map((video) => (video.startsWith('http') ? video : `${baseUrl}${video}`));
    } catch {
        return [];
    }
};






// Media Display Component for table cells
const MediaDisplay = ({ product, navigate, themeMode }) => {
    const images = constructImageUrls(product.ImagePath);
    const videos = constructVideoUrls(product.VideoPath);

    const hasImages = images.length > 0;
    const hasVideos = videos.length > 0;
    const totalMedia = images.length + videos.length;

    if (!hasImages && !hasVideos) {
        return (
            <button
                onClick={() =>
                    navigate(`/admin/product/add`, {
                        state: { tagkey: product.TAGKEY, itemName: product.ITEMNAME }
                    })
                }
                className="text-red-500 border border-red-400 border-dashed text-xs px-1 py-0.5 rounded hover:bg-red-50 transition"
            >
                Need to Add
            </button>
        );
    }

    return (
        <div className="flex gap-1 items-center">
            {/* Display first image thumbnail if available */}
            {hasImages && (
                <img
                    src={images[0]}
                    alt="product"
                    className="w-8 h-8 rounded object-cover"
                    onError={(e) => {
                        e.currentTarget.onerror = null; // prevent infinite loop
                        // e.currentTarget.src = "https://via.placeholder.com/40?text=No+Img";
                    }}
                    loading='lazy'
                />
            )}

            {/* Show additional media count if there are more than 1 media items */}
            {(totalMedia >= 1 || (hasImages && hasVideos)) && (
                <div className="flex items-center gap-1">
                    {/* Video indicator if videos exist */}
                    {hasVideos && (
                        <div className="flex items-center gap-0.5">
                            <svg className="w-3 h-3 text-blue-600" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M8 5v14l11-7z" />
                            </svg>
                            <span className="text-xs text-blue-600 font-small">{videos.length}</span>
                        </div>
                    )}

                    {/* Image count if more than 1 image */}
                    {images.length > 1 && (
                        <div className="flex items-center gap-0.5">
                            <svg className="w-3 h-3 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span className="text-xs text-gray-600 font-small">{images.length}</span>
                        </div>
                    )}
                </div>
            )}

            {/* Edit button */}
            <button
                title="Edit Media"
                onClick={() =>
                    navigate(`/admin/product/add`, {
                        state: {
                            tagkey: product.TAGKEY,
                            itemName: product.ITEMNAME,
                            subItemName: product.SUBITEMNAME,
                            isUpdate: true,
                        },
                    })
                }
                className="ml-1 p-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition"
            >
                <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                    />
                </svg>
            </button>
        </div>
    );
};

// Custom cell renderer for the table
const renderTableCell = (key, row, themeMode, showNextArrow, navigate) => {
    switch (key) {
        case 'sno':
            return <span>{row._index + 1}</span>;

        case 'product':
            return (
                <span className="truncate" title={`${row.ITEMNAME} - ${row.SUBITEMNAME}`}>
                    {row.ITEMNAME} - {row.SUBITEMNAME}
                </span>
            );

        case 'itemId':
            return <span>{row.ITEMID}</span>;

        case 'tagNo':
            return <span>{row.TAGNO}</span>;

        case 'tagKey':
            return <span className="truncate" title={row.TAGKEY}>{row.TAGKEY}</span>;

        case 'media':
            return <MediaDisplay product={row} navigate={navigate} themeMode={themeMode} />;

    

        case 'actions':
            return (
                <ArrowForward
                    className="text-black-300 cursor-pointer mx-auto"
                    style={{ fontSize: 16 }}
                    onClick={() =>
                        navigate(`/admin/product/manage/single`, { state: { tagKey: row.TAGKEY } })
                    }
                />
            );

        default:
            return row[key] || '-';
    }
};

// Main ManageProduct Component
const ManageProduct = () => {
    const { filters, updateFilter } = useFilters();
    const { themeMode } = useContext(MyContext);
    const navigate = useNavigate();

    const [isMobileView, setIsMobileView] = useState(window.innerWidth <= 768);
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(filters.pageSize || 20);
    const [allProducts, setAllProducts] = useState([]);
    const [isInitialFetch, setIsInitialFetch] = useState(true);
    const [totalCount, setTotalCount] = useState(0);

    // Handle window resize for mobile view
    useEffect(() => {
        const handleResize = () => setIsMobileView(window.innerWidth <= 768);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);


  

    // Handle navigation events
    useEffect(() => {
        const handlePopstate = () => {
            setAllProducts([]);
            setIsInitialFetch(true);
            setPage(0);
            setPageSize(filters.pageSize || 20);
        };

        window.addEventListener('popstate', handlePopstate);
        return () => window.removeEventListener('popstate', handlePopstate);
    }, [filters.pageSize]);

    const activeFilters = useMemo(() =>
        getActiveFilters({ ...filters, page, pageSize }),
        [filters, page, pageSize]
    );

    const { data, isFetching, isError, refetch, error } = useFilterItemsQuery(activeFilters);

    // Update products when new data is fetched
    useEffect(() => {
        if (!data?.data) return;

        // Always replace products with new data (no appending)
        setAllProducts(data.data.map((item, index) => ({ ...item, _index: index })));
        setTotalCount(data.totalProducts || data.data.length);
        setIsInitialFetch(false);

    }, [data]);

    // Move to any page (0-based); clears the list so the skeleton shows while it loads
    const goToPage = (next) => {
        if (next === page) return;
        setPage(next);
        setAllProducts([]);
        setIsInitialFetch(true);
    };

    // Handle page size change
    const handlePageSizeChange = (event) => {
        const newSize = Number(event.target.value);
        setPageSize(newSize);
        setPage(0); // Reset to first page
        updateFilter('pageSize', newSize);
        setAllProducts([]);
        setIsInitialFetch(true);
    };


    // Table headers configuration
    const tableHeaders = [
        { key: 'sno', label: 'S.No', align: 'center' },
        { key: 'product', label: 'Product', align: 'left' },
        { key: 'itemId', label: 'Item ID', align: 'left' },
        { key: 'tagNo', label: 'Tag No', align: 'left' },
        { key: 'tagKey', label: 'Tag Key', align: 'left' },
        { key: 'media', label: 'Media', align: 'left' },
        { key: 'actions', label: 'Full Details', align: 'center' },
    ];

    // Mobile view headers (fewer columns)
    const mobileHeaders = [
        { key: 'sno', label: 'S.No', align: 'center' },
        { key: 'tagKey', label: 'Tag Key', align: 'left' },
        { key: 'product', label: 'Product', align: 'left' },
        { key: 'media', label: 'Media', align: 'left' },
        { key: 'details', label: 'Full Details', align: 'center' },
        { key: 'actions', label: 'Details', align: 'center' },
    ];

    return (
        <div className="p-2 mt-2">
            <div className="rounded-xl border border-border bg-surface p-[12px] sm:p-[16px]">
                <div className="mb-[12px]">
                    <h2 className="m-0 text-sm font-semibold text-primaryText">Products</h2>
                    <p className="m-0 mt-0.5 text-xs text-mutedText">{totalCount ? `${totalCount} Products` : 'Search And Filter Your Catalogue'}</p>
                </div>

                {/* Filters */}
                <FilterSection />

                <div className="mt-[16px]">
                    <AdvancedTable
                        headers={isMobileView ? mobileHeaders : tableHeaders}
                        data={allProducts}
                        isLoading={isInitialFetch && isFetching}
                        isError={isError}
                        error={error}
                        onRetry={refetch}
                        renderCell={(key, row, themeMode, showNextArrow) =>
                            renderTableCell(key, row, themeMode, showNextArrow, navigate)
                        }
                        themeMode={themeMode}
                        maxHeight="600px"
                        emptyMessage="No Products Match Your Filters"
                        actionColumn
                        pagination={{
                            page,
                            pageSize,
                            total: totalCount,
                            onPageChange: goToPage,
                            onPageSizeChange: (n) => handlePageSizeChange({ target: { value: n } }),
                            pageSizeOptions: [10, 20, 30, 50, 100],
                            itemLabel: 'products',
                        }}
                    />
                </div>
            </div>
        </div>
    );
};

export default ManageProduct;