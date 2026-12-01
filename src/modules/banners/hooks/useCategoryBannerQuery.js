import { useQuery } from "@tanstack/react-query"; 
import { CategoryBannersService } from "../api/bannersService";

export const useBannersQuery = () => {
    return useQuery({
        queryKey: ['banners'],
        queryFn: CategoryBannersService.getCategoryBanners,
    });
};