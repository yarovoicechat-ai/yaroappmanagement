// API Client with automatic token injection, local fallback, XHR progress for large build uploads

export const getApiBaseUrl = () => {
    if (typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname)) {
        return process.env.NEXT_PUBLIC_LOCAL_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:3101';
    }
    const configuredBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.yaroapp.in';
    return configuredBaseUrl.replace(/\/+$/, '').replace(/\/api$/i, '');
};

export interface ApiResponse<T = any> {
    success: boolean;
    message: string;
    data?: T;
}

export interface ApiError {
    success: false;
    message: string;
    error?: string;
}

class ApiClient {
    private baseURL: string;

    constructor(baseURL: string) {
        this.baseURL = baseURL;
    }

    private getEffectiveBaseUrl(): string {
        return getApiBaseUrl();
    }

    private getHeaders(): HeadersInit {
        const headers: HeadersInit = {
            'Content-Type': 'application/json',
        };

        if (typeof window !== 'undefined') {
            const token = localStorage.getItem('admin_token');
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }
        }

        return headers;
    }

    private async handleResponse<T>(response: Response): Promise<ApiResponse<T>> {
        const rawBody = await response.text();
        let data: Record<string, unknown> = {};
        if (rawBody) {
            try {
                data = JSON.parse(rawBody) as Record<string, unknown>;
            } catch {
                const isHtml = /<!doctype\s+html|<html[\s>]/i.test(rawBody);
                if (isHtml) {
                    const preMatch = rawBody.match(/<pre[^>]*>([\s\S]*?)<\/pre>/i);
                    const extracted = preMatch ? preMatch[1].replace(/<[^>]+>/g, '').trim() : '';
                    data = {
                        message: extracted || `Endpoint returned HTTP ${response.status} HTML error (backend route may not be deployed yet)`,
                    };
                } else {
                    data = { message: rawBody };
                }
            }
        }

        if (!response.ok) {
            if (response.status === 401 && typeof window !== 'undefined') {
                localStorage.removeItem('admin_token');
                localStorage.removeItem('admin_refresh_token');
                localStorage.removeItem('admin_user');
                document.cookie = 'admin_token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
                document.cookie = 'admin_refresh_token=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;';
                if (window.location.pathname !== '/login') {
                    window.location.href = '/login';
                }
            }

            const message = String(data.message || data.error || `Request failed (${response.status})`);
            const error = new Error(message) as Error & { status?: number; details?: unknown };
            error.status = response.status;
            error.details = data;
            throw error;
        }

        if (typeof data === 'object' && data !== null && !('success' in data)) {
            return {
                success: true,
                message: 'Success',
                data: data as T
            };
        }

        return data as unknown as ApiResponse<T>;
    }

    private async fetchWithTimeout(url: string, options: RequestInit, timeoutMs = 15000): Promise<Response> {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
            return await fetch(url, { ...options, signal: controller.signal });
        } catch (error: unknown) {
            if (error instanceof Error && error.name === 'AbortError') {
                const err = new Error('Request timed out. Please try again.') as Error & { status?: number };
                err.status = 504;
                throw err;
            }
            throw error;
        } finally {
            clearTimeout(timer);
        }
    }

    private catchNetworkError(error: unknown): never {
        const baseUrl = this.getEffectiveBaseUrl();
        if (error instanceof TypeError && error.message === 'Failed to fetch') {
            const err = new Error(`Backend server connection failed (${baseUrl}). Please check if the server is running or if Nginx client_max_body_size allows large build uploads (70MB+).`) as Error & { status?: number };
            err.status = 503;
            throw err;
        }
        throw error;
    }

    async get<T = any>(endpoint: string, params?: Record<string, unknown>): Promise<ApiResponse<T>> {
        try {
            const baseUrl = this.getEffectiveBaseUrl();
            const url = new URL(`${baseUrl}${endpoint}`);
            if (params) {
                const actualParams: Record<string, unknown> = (params.params && typeof params.params === 'object' && !Array.isArray(params.params))
                    ? (params.params as Record<string, unknown>)
                    : params;
                Object.keys(actualParams).forEach(key => {
                    if (actualParams[key] !== undefined && actualParams[key] !== null) {
                        url.searchParams.append(key, String(actualParams[key]));
                    }
                });
            }

            const response = await this.fetchWithTimeout(url.toString(), {
                method: 'GET',
                headers: this.getHeaders(),
                cache: 'no-store',
            });

            return await this.handleResponse<T>(response);
        } catch (error) {
            this.catchNetworkError(error);
        }
    }

    async post<T = any>(endpoint: string, body?: unknown): Promise<ApiResponse<T>> {
        try {
            const baseUrl = this.getEffectiveBaseUrl();
            const response = await this.fetchWithTimeout(`${baseUrl}${endpoint}`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(body),
            });

            return await this.handleResponse<T>(response);
        } catch (error) {
            this.catchNetworkError(error);
        }
    }

    async patch<T = any>(endpoint: string, body?: unknown): Promise<ApiResponse<T>> {
        try {
            const baseUrl = this.getEffectiveBaseUrl();
            const response = await this.fetchWithTimeout(`${baseUrl}${endpoint}`, {
                method: 'PATCH',
                headers: this.getHeaders(),
                body: JSON.stringify(body),
            });

            return await this.handleResponse<T>(response);
        } catch (error) {
            this.catchNetworkError(error);
        }
    }

    async put<T = any>(endpoint: string, body?: unknown): Promise<ApiResponse<T>> {
        try {
            const baseUrl = this.getEffectiveBaseUrl();
            const response = await this.fetchWithTimeout(`${baseUrl}${endpoint}`, {
                method: 'PUT',
                headers: this.getHeaders(),
                body: JSON.stringify(body),
            });

            return await this.handleResponse<T>(response);
        } catch (error) {
            this.catchNetworkError(error);
        }
    }

    async delete<T = any>(endpoint: string): Promise<ApiResponse<T>> {
        try {
            const baseUrl = this.getEffectiveBaseUrl();
            const response = await this.fetchWithTimeout(`${baseUrl}${endpoint}`, {
                method: 'DELETE',
                headers: this.getHeaders(),
            });

            return await this.handleResponse<T>(response);
        } catch (error) {
            this.catchNetworkError(error);
        }
    }

    /**
     * Large file upload via XMLHttpRequest for real-time progress and better error diagnostics
     */
    async uploadFile<T = any>(
        endpoint: string,
        formData: FormData,
        onProgress?: (percent: number) => void
    ): Promise<ApiResponse<T>> {
        const baseUrl = this.getEffectiveBaseUrl();
        const fullUrl = `${baseUrl}${endpoint}`;

        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            xhr.open('POST', fullUrl);

            if (typeof window !== 'undefined') {
                const token = localStorage.getItem('admin_token');
                if (token) {
                    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
                }
            }

            if (xhr.upload && onProgress) {
                xhr.upload.onprogress = (event) => {
                    if (event.lengthComputable) {
                        const percent = Math.round((event.loaded / event.total) * 100);
                        onProgress(percent);
                    }
                };
            }

            xhr.onload = () => {
                let data: any = {};
                try {
                    data = JSON.parse(xhr.responseText);
                } catch {
                    data = { message: xhr.responseText };
                }

                if (xhr.status >= 200 && xhr.status < 300) {
                    if (typeof data === 'object' && data !== null && !('success' in data)) {
                        resolve({ success: true, message: 'Success', data });
                    } else {
                        resolve(data);
                    }
                } else if (xhr.status === 413) {
                    reject(new Error('File size too large (413 Payload Too Large). Please ensure server Nginx client_max_body_size is 250M.'));
                } else {
                    reject(new Error(data.message || data.error || `Upload failed with status ${xhr.status}`));
                }
            };

            xhr.onerror = () => {
                reject(new Error(`Upload failed: Connection reset by server (${baseUrl}). This occurs when uploading large APK files (70MB+) if Nginx 'client_max_body_size' is restricted (default 1M/10M) on api.yaroapp.in. Please update Nginx client_max_body_size to 300M or use the Direct URL tab.`));
            };

            xhr.send(formData);
        });
    }
}

export const apiClient = new ApiClient(getApiBaseUrl());
