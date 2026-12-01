import { useQuery } from "@tanstack/react-query"; 
import { offerBannersService } from "../api/bannersService";

export const useBannersQuery = () => {
    return useQuery({
        queryKey: ['banners'],
        queryFn: offerBannersService.getOfferBanners,
    });
};