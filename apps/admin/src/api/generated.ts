// Generated from packages/contracts/openapi.yaml by tools/generate-types.mjs.
// Do not edit by hand. Change the contract, then run `pnpm generate:types`.
export interface paths {
    "/health/live": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getLiveness"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health/ready": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getReadiness"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/audit-events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listAuditEvents"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/contents": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listAdminContents"];
        put?: never;
        post: operations["createDraft"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/contents/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        get: operations["getAdminContent"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["updateDraft"];
        trace?: never;
    };
    "/v1/admin/contents/{id}/approve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["approveContent"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/contents/{id}/publish": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["publishContent"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/contents/{id}/reject": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["rejectContent"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/contents/{id}/revisions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listContentRevisions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/contents/{id}/submit": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["submitContent"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/contents/{id}/unpublish": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["unpublishContent"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/inquiries": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listInquiries"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/inquiries/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getInquiry"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getCurrentUser"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Requires an exact trusted `Origin` or same-origin `Referer` before creating a session. */
        post: operations["login"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/sessions/current": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete: operations["logout"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/public/contents": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listPublicContents"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/public/contents/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getPublicContent"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/public/test-inquiries": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** @description Only available in local/staging when explicitly enabled. Production always returns 404. */
        post: operations["createTestInquiry"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        AdminContent: components["schemas"]["PublicContent"] & {
            /** Format: uuid */
            authorId: string;
            /** Format: uuid */
            reviewerId: string | null;
            status: components["schemas"]["ContentStatus"];
            /** Format: date-time */
            updatedAt: string;
            version: number;
        };
        AuditListResponse: {
            data?: {
                action?: string;
                /** Format: uuid */
                actorId?: string | null;
                /** Format: date-time */
                createdAt?: string;
                /** Format: uuid */
                id?: string;
                requestId?: string;
                /** @enum {string} */
                result?: "success" | "failure" | "denied";
                targetId?: string | null;
                targetType?: string;
            }[];
            meta?: components["schemas"]["PaginationMeta"];
            /** Format: uuid */
            requestId?: string;
        };
        ContentCreate: {
            /** @default  */
            body: string;
            category: string;
            isDemo: boolean;
            summary?: string;
            title: string;
            type: components["schemas"]["ContentType"];
        };
        ContentPatch: {
            body?: string;
            category?: string;
            isDemo?: boolean;
            summary?: string | null;
            title?: string;
            type?: components["schemas"]["ContentType"];
            version: number;
        };
        /** @enum {string} */
        ContentStatus: "draft" | "pending_review" | "approved" | "published";
        /** @enum {string} */
        ContentType: "school" | "academics" | "outcomes" | "campus" | "student_union" | "news" | "admissions" | "contact";
        ErrorResponse: {
            error: {
                /** @enum {string} */
                code: "VALIDATION_FAILED" | "UNAUTHENTICATED" | "AUTH_FAILED" | "FORBIDDEN" | "SELF_REVIEW_FORBIDDEN" | "CSRF_INVALID" | "NOT_FOUND" | "VERSION_CONFLICT" | "INVALID_TRANSITION" | "IDEMPOTENCY_CONFLICT" | "RATE_LIMITED" | "INTERNAL_ERROR";
                details?: unknown;
                message: string;
            };
            /** Format: uuid */
            requestId: string;
        };
        HealthResponse: {
            data?: {
                /** @enum {string} */
                status?: "ok" | "ready" | "unavailable";
            };
            /** Format: uuid */
            requestId?: string;
        };
        Inquiry: {
            /** Format: date-time */
            createdAt: string;
            /** Format: uuid */
            id: string;
            isTest: boolean;
            /** @enum {string} */
            kind: "consultation" | "visit";
            message: string | null;
            /** @enum {string} */
            status: "new" | "viewed";
            testContact: string;
            testName: string;
        };
        InquiryCreatedResponse: {
            data?: {
                /** Format: date-time */
                createdAt: string;
                /** Format: uuid */
                id: string;
            };
            /** Format: uuid */
            requestId?: string;
        };
        LoginRequest: {
            password: string;
            username: string;
        };
        LoginResponse: {
            data?: {
                csrfToken: string;
                /** @enum {string} */
                environment: "local" | "staging" | "production";
                /** Format: uuid */
                id: string;
                roles: components["schemas"]["Role"][];
                username: string;
            };
            /** Format: uuid */
            requestId?: string;
        };
        MeResponse: {
            data?: {
                /** @enum {string} */
                environment: "local" | "staging" | "production";
                /** Format: uuid */
                id: string;
                roles: components["schemas"]["Role"][];
                username: string;
            };
            /** Format: uuid */
            requestId?: string;
        };
        PaginationMeta: {
            page: number;
            pageSize: number;
            total: number;
        };
        PublicContent: {
            body: string;
            category: string;
            /** Format: uuid */
            id: string;
            isDemo: boolean;
            /** Format: date-time */
            publishedAt: string;
            summary: string | null;
            title: string;
            type: components["schemas"]["ContentType"];
        };
        RevisionListResponse: {
            data?: {
                /** Format: uuid */
                actorId?: string;
                /** Format: date-time */
                createdAt?: string;
                /** Format: uuid */
                id?: string;
                snapshot?: Record<string, never>;
                version?: number;
            }[];
            meta?: components["schemas"]["PaginationMeta"];
            /** Format: uuid */
            requestId?: string;
        };
        /** @enum {string} */
        Role: "editor" | "reviewer" | "admissions" | "admin";
        TestInquiryCreate: {
            /** @constant */
            isTest: true;
            /** @enum {string} */
            kind: "consultation" | "visit";
            message?: string;
            testContact: string;
            testName: string;
        };
    };
    responses: {
        /** @description Unified login failure */
        AuthFailed: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorResponse"];
            };
        };
        /** @description Version, transition or idempotency conflict */
        Conflict: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorResponse"];
            };
        };
        /** @description Transition succeeded */
        ContentActionSuccess: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": {
                    data?: components["schemas"]["AdminContent"];
                    /** Format: uuid */
                    requestId?: string;
                };
            };
        };
        /** @description Role, ownership or CSRF check failed */
        Forbidden: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorResponse"];
            };
        };
        /** @description Resource not found or hidden */
        NotFound: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorResponse"];
            };
        };
        /** @description Rate limit exceeded */
        RateLimited: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorResponse"];
            };
        };
        /** @description Missing or invalid session */
        Unauthenticated: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorResponse"];
            };
        };
        /** @description Validation failed */
        ValidationError: {
            headers: {
                [name: string]: unknown;
            };
            content: {
                "application/json": components["schemas"]["ErrorResponse"];
            };
        };
    };
    parameters: {
        ContentId: string;
    };
    requestBodies: {
        VersionRequest: {
            content: {
                "application/json": {
                    version: number;
                };
            };
        };
    };
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    getLiveness: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Process is alive */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HealthResponse"];
                };
            };
        };
    };
    getReadiness: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Database is reachable */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HealthResponse"];
                };
            };
            /** @description Database is unavailable */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HealthResponse"];
                };
            };
        };
    };
    listAuditEvents: {
        parameters: {
            query?: {
                action?: string;
                from?: string;
                page?: number;
                pageSize?: number;
                to?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Append-only audit events */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AuditListResponse"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["Forbidden"];
        };
    };
    listAdminContents: {
        parameters: {
            query?: {
                category?: string;
                page?: number;
                pageSize?: number;
                status?: components["schemas"]["ContentStatus"];
                type?: components["schemas"]["ContentType"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Content visible to the role */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data?: components["schemas"]["AdminContent"][];
                        meta?: components["schemas"]["PaginationMeta"];
                        /** Format: uuid */
                        requestId?: string;
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["Forbidden"];
        };
    };
    createDraft: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ContentCreate"];
            };
        };
        responses: {
            /** @description Draft created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data?: components["schemas"]["AdminContent"];
                        /** Format: uuid */
                        requestId?: string;
                    };
                };
            };
            400: components["responses"]["ValidationError"];
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["Forbidden"];
        };
    };
    getAdminContent: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Content detail */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data?: components["schemas"]["AdminContent"];
                        /** Format: uuid */
                        requestId?: string;
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    updateDraft: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ContentPatch"];
            };
        };
        responses: {
            /** @description Draft updated with version incremented */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data?: components["schemas"]["AdminContent"];
                        /** Format: uuid */
                        requestId?: string;
                    };
                };
            };
            400: components["responses"]["ValidationError"];
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
        };
    };
    approveContent: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["ContentId"];
            };
            cookie?: never;
        };
        requestBody: components["requestBodies"]["VersionRequest"];
        responses: {
            200: components["responses"]["ContentActionSuccess"];
            400: components["responses"]["ValidationError"];
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
        };
    };
    publishContent: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["ContentId"];
            };
            cookie?: never;
        };
        requestBody: components["requestBodies"]["VersionRequest"];
        responses: {
            200: components["responses"]["ContentActionSuccess"];
            400: components["responses"]["ValidationError"];
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
        };
    };
    rejectContent: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["ContentId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": {
                    reason: string;
                    version: number;
                };
            };
        };
        responses: {
            200: components["responses"]["ContentActionSuccess"];
            400: components["responses"]["ValidationError"];
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
        };
    };
    listContentRevisions: {
        parameters: {
            query?: {
                page?: number;
                pageSize?: number;
            };
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Revisions newest first */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RevisionListResponse"];
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    submitContent: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["ContentId"];
            };
            cookie?: never;
        };
        requestBody: components["requestBodies"]["VersionRequest"];
        responses: {
            200: components["responses"]["ContentActionSuccess"];
            400: components["responses"]["ValidationError"];
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
        };
    };
    unpublishContent: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["ContentId"];
            };
            cookie?: never;
        };
        requestBody: components["requestBodies"]["VersionRequest"];
        responses: {
            200: components["responses"]["ContentActionSuccess"];
            400: components["responses"]["ValidationError"];
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
        };
    };
    listInquiries: {
        parameters: {
            query?: {
                from?: string;
                kind?: "consultation" | "visit";
                page?: number;
                pageSize?: number;
                to?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Test inquiry list */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data?: components["schemas"]["Inquiry"][];
                        meta?: components["schemas"]["PaginationMeta"];
                        /** Format: uuid */
                        requestId?: string;
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["Forbidden"];
        };
    };
    getInquiry: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Test inquiry detail */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data?: components["schemas"]["Inquiry"];
                        /** Format: uuid */
                        requestId?: string;
                    };
                };
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["Forbidden"];
            404: components["responses"]["NotFound"];
        };
    };
    getCurrentUser: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Current identity */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MeResponse"];
                };
            };
            401: components["responses"]["Unauthenticated"];
        };
    };
    login: {
        parameters: {
            query?: never;
            header?: {
                /** @description Must equal the configured CORS origin. A same-origin Referer is accepted when Origin is absent. */
                Origin?: string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LoginRequest"];
            };
        };
        responses: {
            /** @description Login succeeded; session and CSRF cookies are set */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LoginResponse"];
                };
            };
            401: components["responses"]["AuthFailed"];
            403: components["responses"]["Forbidden"];
            429: components["responses"]["RateLimited"];
        };
    };
    logout: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Session revoked */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            401: components["responses"]["Unauthenticated"];
            403: components["responses"]["Forbidden"];
        };
    };
    listPublicContents: {
        parameters: {
            query?: {
                category?: string;
                page?: number;
                pageSize?: number;
                type?: components["schemas"]["ContentType"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Published content only */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PublicContent"][];
                        meta: components["schemas"]["PaginationMeta"];
                        /** Format: uuid */
                        requestId: string;
                    };
                };
            };
            400: components["responses"]["ValidationError"];
        };
    };
    getPublicContent: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Published content */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        data: components["schemas"]["PublicContent"];
                        /** Format: uuid */
                        requestId: string;
                    };
                };
            };
            404: components["responses"]["NotFound"];
        };
    };
    createTestInquiry: {
        parameters: {
            query?: never;
            header: {
                "Idempotency-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TestInquiryCreate"];
            };
        };
        responses: {
            /** @description Idempotent replay */
            200: {
                headers: {
                    "Idempotent-Replay"?: "true";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InquiryCreatedResponse"];
                };
            };
            /** @description First successful submission */
            201: {
                headers: {
                    "Idempotent-Replay"?: string;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InquiryCreatedResponse"];
                };
            };
            400: components["responses"]["ValidationError"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
            429: components["responses"]["RateLimited"];
        };
    };
}
