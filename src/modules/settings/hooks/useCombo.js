import { useMutation ,useQuery } from "@tanstack/react-query";
import { comboService, allComboProducts ,updateCombo } from "../api/comboProductsService";

export function useCombo(){
    return useMutation({
        mutationKey:["combos"],
        mutationFn: (payload)=>comboService(payload),
    })
}
export function useUpdateCombo(){
    return useMutation({
        mutationKey : ["combos"],
        // Called with { comboId, ...payload }; PUT /combos/{comboId} with the rest as the body.
        mutationFn : ({ comboId, ...payload })=> updateCombo({ id: comboId, payload }),
    })
}

export function useComboProcuts(){

    return useQuery({
        queryKey : ["combos"],
        queryFn: () => allComboProducts(),
        select : (res)=>res
    })
}