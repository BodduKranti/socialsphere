import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { createRequest, fetchRequest, updateFormRequest, updateRequest } from "../services/ApiRequest"
import { Routes } from "../types"

//USER REGISTER
export const useUserRegister = () => {
    return useMutation({
        mutationKey: ['user-register'],
        mutationFn: (payload: Record<string, unknown>) => createRequest(Routes.REGISTER_USER, payload)
    })
}


//USER LOGIN
export const useUserLogin = () => {
    return useMutation({
        mutationKey: ['user-login'],
        mutationFn: (payload: Record<string, unknown>) => createRequest(Routes.LOGIN_USER, payload)
    })
}

//USER GOOGLE LOGIN
export const userGoogleLogin = () => {
    return useMutation({
        mutationKey: ['user-google-login'],
        mutationFn: (payload: any) => createRequest(Routes.GOOGLE_LOGIN_REGISTER, payload)
    })
}


//USER UPDATE
export const useUserUpdate = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ['user-Update'],
        mutationFn: (payload: { name?: string; email?: string; bio?: string }) => updateRequest(Routes.UPDATE_USER, payload),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ['get-user'] })
        }
    })
}

export const useAvatarUpload = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ['user-avatar-upload'],
        mutationFn: (formData: FormData) => updateFormRequest(
            `${Routes.UPDATE_USER}/avatar`,
            formData
        ),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ['get-user'] })
        }
    })
}

//GET USER
export const useGetUser = (token = true) => {
    return useQuery({
        queryKey: ['get-user'],
        queryFn: () => fetchRequest(Routes.GET_USER),
        enabled: !!token
    })
}

//SEND OTP
export const useUserSendOTP = () => {
    return useMutation({
        mutationKey: ['user-EMAIL-OTP'],
        mutationFn: (payload: Record<string, unknown>) => createRequest(Routes.SEND_OTP, payload)
    })
}

//VERIFY OTP
export const useUserVerifyOTP = () => {
    return useMutation({
        mutationKey: ['user-VERIFY-OTP'],
        mutationFn: (payload: Record<string, unknown>) => createRequest(Routes.VERIFY_OTP, payload)
    })
}

//CHANGE PASSWORD
export const useUserChangePassword = () => {
    return useMutation({
        mutationKey: ['user-Change-password'],
        mutationFn: (payload: Record<string, unknown>) => createRequest(Routes.CHANGE_PASSWORD, payload)
    })
}

//GET-ALL USERS
export const useGetAllUSers = <T = unknown>(token = true) => {
    return useQuery({
        queryKey: ['get-all-users'],
        queryFn: () => fetchRequest<T[]>(Routes.GET_ALL_USER),
        enabled: !!token
    })
}

export interface ExploreUsersResponse<T> {
    users: T[]
    page: number
    limit: number
    total: number
    hasMore: boolean
}

export const useGetExploreUsers = <T = unknown>(page: number, token = true) => useQuery({
    queryKey: ['explore-users', page],
    queryFn: () => fetchRequest<ExploreUsersResponse<T>>(Routes.EXPLORE_USERS, { page, limit: 20 }),
    enabled: Boolean(token)
})

//GET-ALL USERS
export const useFolollowUnfollow = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationKey: ['user-follow-unfollow'],
        mutationFn: (id: string) => createRequest(`${Routes.USER_FOLLOW_UNFOLLOW}${id}/follow`, {}),
        onSettled: () => {
            void queryClient.invalidateQueries({ queryKey: ['get-all-users'] })
            void queryClient.invalidateQueries({ queryKey: ['explore-users'] })
            void queryClient.invalidateQueries({ queryKey: ['get-user'] })
        }
    })
}