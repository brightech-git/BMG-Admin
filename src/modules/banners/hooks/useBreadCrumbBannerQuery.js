import { useQuery } from "@tanstack/react-query"; 
import { BreadCrumbBannersService } from "../api/bannersService";

export const useBannersQuery = () => {
    return useQuery({
        queryKey: ['banners'],
        queryFn: BreadCrumbBannersService.getBreadCrumbBanners,
    });
};