import { useQuery } from "@tanstack/react-query"; 
import { occasionBannersService } from "../api/bannersService";

export const useBannersQuery = () => {
    return useQuery({
        queryKey: ['banners'],
        queryFn: occasionBannersService.getOccasionBanners,
    });
};