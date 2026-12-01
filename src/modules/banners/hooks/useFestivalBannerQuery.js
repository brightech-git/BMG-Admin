import { useQuery } from "@tanstack/react-query"; 
import { FestivalBannersService } from "../api/bannersService";

export const useBannersQuery = () => {
    return useQuery({
        queryKey: ['banners'],
        queryFn: FestivalBannersService.getFestivalBanners,
    });
};