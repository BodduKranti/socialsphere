import { apiFormRequest, apiRequest } from "./AxiosInstance";

export const fetchRequest = async <T = unknown>(
    URL: string,
    params?: Record<string, unknown>
): Promise<T> => {
    const response = await apiRequest.get<T>(URL, { params });
    return response.data;
};

export const createRequest = async <T = unknown, P = unknown>(
    URL: string,
    payload: P
): Promise<T> => {
    const response = await apiRequest.post<T>(URL, payload);
    return response.data;
};

export const createformRequest = async <T = unknown, P = unknown>(
    URL: string,
    payload: P
): Promise<T> => {
    const response = await apiFormRequest.post<T>(URL, payload);
    return response.data;
};
export const updateFormRequest = async <T = unknown, P = unknown>(
    URL: string,
    payload: P
): Promise<T> => {
    const response = await apiFormRequest.put<T>(URL, payload);
    return response.data;
};
export const updateRequest = async <T = unknown, P = unknown>(
    URL: string,
    payload: P
): Promise<T> => {
    const response = await apiRequest.put<T>(URL, payload);
    return response.data;
};

export const patchRequest = async <T = unknown, P = unknown>(
    URL: string,
    payload: P
): Promise<T> => {
    const response = await apiRequest.patch<T>(URL, payload);
    return response.data;
};

export const deleteRequest = async <T = unknown>(
    URL: string
): Promise<T> => {
    const response = await apiRequest.delete<T>(URL);
    return response.data;
};