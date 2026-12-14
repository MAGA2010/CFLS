// Generated from packages/contracts/openapi.yaml by packages/contracts/tools/generate-types.mjs.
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
    "/v1/admin/activities": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listAdminActivities"];
        put?: never;
        post: operations["createAdminActivity"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/activities/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch: operations["updateAdminActivityStatus"];
        trace?: never;
    };
    "/v1/admin/activities/{id}/registrations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listActivityRegistrations"];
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
    "/v1/admin/media": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listAdminMedia"];
        put?: never;
        post: operations["uploadAdminMedia"];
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
    "/v1/admin/stats": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getAdminStats"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/users/{id}/category-grants": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listCategoryGrants"];
        put: operations["putCategoryGrant"];
        post?: never;
        delete: operations["deleteCategoryGrant"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/public/activities": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["listPublicActivities"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/public/activities/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getPublicActivity"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/public/activities/{id}/registrations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post: operations["createActivityRegistration"];
        delete?: never;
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
    "/v1/public/media/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get: operations["getPublicMedia"];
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
        Activity: {
            /** Format: date-time */
            endsAt: string;
            /** Format: uuid */
            id: string;
            location?: string | null;
            /** Format: date-time */
            startsAt: string;
            /** @enum {string} */
            status: "scheduled" | "cancelled" | "finished";
            title: string;
        };
        ActivityCreate: {
            /** Format: date-time */
            endsAt: string;
            location?: string;
            /** Format: date-time */
            startsAt: string;
            /** @enum {string} */
            status?: "scheduled" | "cancelled" | "finished";
            title: string;
        };
        ActivityListResponse: {
            data?: components["schemas"]["Activity"][];
            meta?: components["schemas"]["PaginationMeta"];
            /** Format: uuid */
            requestId?: string;
        };
        ActivityRegistration: {
            /** Format: date-time */
            createdAt: string;
            /** Format: uuid */
            id: string;
            /** @enum {string} */
            status: "new" | "viewed";
            testContact: string;
            testName: string;
        };
        ActivityRegistrationCreate: {
            testContact: string;
            testName: string;
        };
        ActivityRegistrationListResponse: {
            data?: components["schemas"]["ActivityRegistration"][];
            /** Format: uuid */
            requestId?: string;
        };
        ActivityRegistrationResponse: {
            data?: {
                /** Format: uuid */
                activityId?: string;
                /** Format: uuid */
                id?: string;
                status?: string;
            };
            /** Format: uuid */
            requestId?: string;
        };
        ActivityResponse: {
            data?: components["schemas"]["Activity"];
            /** Format: uuid */
            requestId?: string;
        };
        ActivityStatusUpdate: {
            /** @enum {string} */
            status: "scheduled" | "cancelled" | "finished";
        };
        AdminActivity: components["schemas"]["Activity"] & {
            registrationCount?: number;
        };
        AdminActivityListResponse: {
            data?: components["schemas"]["AdminActivity"][];
            /** Format: uuid */
            requestId?: string;
        };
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
        CategoryGrant: {
            category: string;
            type: string;
        };
        CategoryGrantCreate: {
            category: string;
            type: string;
        };
        CategoryGrantListResponse: {
            data?: components["schemas"]["CategoryGrant"][];
            /** Format: uuid */
            requestId?: string;
        };
        CategoryGrantResponse: {
            data?: {
                category: string;
                type: string;
                /** Format: uuid */
                userId: string;
            };
            /** Format: uuid */
            requestId?: string;
        };
        /** @description Discriminated structured block; type selects the shape. Unknown types are rejected. */
        ContentBlock: {
            id?: string;
            text: string;
            /** @enum {string} */
            type: "paragraph";
        } | {
            id?: string;
            /** @enum {integer} */
            level: 2 | 3;
            text: string;
            /** @enum {string} */
            type: "heading";
        } | {
            alt?: string;
            caption?: string;
            id?: string;
            /** @enum {string} */
            type: "image";
            /** Format: uri */
            url: string;
        } | {
            id?: string;
            items: {
                date: string;
                description?: string;
                title: string;
            }[];
            /** @enum {string} */
            type: "timeline";
        } | {
            id?: string;
            items: {
                answer: string;
                question: string;
            }[];
            /** @enum {string} */
            type: "faq";
        } | {
            headers: string[];
            id?: string;
            rows: string[][];
            /** @enum {string} */
            type: "table";
        } | {
            id?: string;
            items: {
                location?: string;
                time: string;
                title: string;
            }[];
            /** @enum {string} */
            type: "schedule";
        };
        ContentCreate: {
            blocks?: components["schemas"]["ContentBlock"][];
            /** @default  */
            body: string;
            category: string;
            isDemo: boolean;
            summary?: string;
            title: string;
            type: components["schemas"]["ContentType"];
        };
        ContentPatch: {
            blocks?: components["schemas"]["ContentBlock"][] | null;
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
                code: "VALIDATION_FAILED" | "UNAUTHENTICATED" | "AUTH_FAILED" | "FORBIDDEN" | "SELF_REVIEW_FORBIDDEN" | "CSRF_INVALID" | "NOT_FOUND" | "VERSION_CONFLICT" | "INVALID_TRANSITION" | "IDEMPOTENCY_CONFLICT" | "CONFLICT" | "RATE_LIMITED" | "INTERNAL_ERROR";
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
        MediaAsset: {
            /** @enum {string} */
            contentType: "image/png" | "image/jpeg" | "image/webp";
            /** Format: date-time */
            createdAt: string;
            filename: string;
            /** Format: uuid */
            id: string;
            /** Format: uuid */
            ownerId?: string;
            sizeBytes: number;
            url: string;
        };
        MediaListResponse: {
            data?: components["schemas"]["MediaAsset"][];
            /** Format: uuid */
            requestId?: string;
        };
        MediaResponse: {
            data?: components["schemas"]["MediaAsset"];
            /** Format: uuid */
            requestId?: string;
        };
        MeResponse: {
            data?: {
                /** @description Present when the readable cfls_csrf cookie is valid. The admin console uses it as X-CSRF-Token after a page refresh. Omitted when the cookie is missing or invalid; the client then re-logs in. */
                csrfToken?: string;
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
            blocks: components["schemas"]["ContentBlock"][] | null;
            body: string;
            category: string;
            /** Format: uuid */
            id: string;
            isDemo: boolean;
            /** Format: date-time */
            publishedAt: string | null;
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
        StatsResponse: {
            data?: {
                byStatus: {
                    approved?: number;
                    draft?: number;
                    pending_review?: number;
                    published?: number;
                };
                pendingReview: number;
                publishedLast7Days: number;
                recentActions: {
                    action?: string;
                    actorId?: string | null;
                    /** Format: date-time */
                    createdAt?: string;
                    /** Format: uuid */
                    id?: string;
                    result?: string;
                    targetId?: string | null;
                    targetType?: string;
                }[];
                testInquiries: number;
            };
            /** Format: uuid */
            requestId?: string;
        };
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
        ActivityId: string;
        ContentId: string;
        MediaId: string;
        UserId: string;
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
    listAdminActivities: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description All activities incl. cancelled with registration counts */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AdminActivityListResponse"];
                };
            };
            401: components["responses"]["Unauthenticated"];
        };
    };
    createAdminActivity: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ActivityCreate"];
            };
        };
        responses: {
            /** @description Created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActivityResponse"];
                };
            };
            400: components["responses"]["ValidationError"];
            403: components["responses"]["Forbidden"];
        };
    };
    updateAdminActivityStatus: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["ActivityId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ActivityStatusUpdate"];
            };
        };
        responses: {
            /** @description Updated */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActivityResponse"];
                };
            };
            404: components["responses"]["NotFound"];
        };
    };
    listActivityRegistrations: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["ActivityId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Registrations */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActivityRegistrationListResponse"];
                };
            };
            403: components["responses"]["Forbidden"];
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
                authorId?: string;
                category?: string;
                keyword?: string;
                page?: number;
                pageSize?: number;
                status?: components["schemas"]["ContentStatus"];
                type?: components["schemas"]["ContentType"];
                updatedFrom?: string;
                updatedTo?: string;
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
    listAdminMedia: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Media assets */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MediaListResponse"];
                };
            };
            401: components["responses"]["Unauthenticated"];
        };
    };
    uploadAdminMedia: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /** Format: binary */
                    file: string;
                };
            };
        };
        responses: {
            /** @description Uploaded */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MediaResponse"];
                };
            };
            400: components["responses"]["ValidationError"];
            403: components["responses"]["Forbidden"];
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
    getAdminStats: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Aggregate dashboard stats */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StatsResponse"];
                };
            };
            401: components["responses"]["Unauthenticated"];
        };
    };
    listCategoryGrants: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["UserId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Grants */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CategoryGrantListResponse"];
                };
            };
            403: components["responses"]["Forbidden"];
        };
    };
    putCategoryGrant: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["UserId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CategoryGrantCreate"];
            };
        };
        responses: {
            /** @description Granted */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CategoryGrantResponse"];
                };
            };
            400: components["responses"]["ValidationError"];
            403: components["responses"]["Forbidden"];
        };
    };
    deleteCategoryGrant: {
        parameters: {
            query: {
                category: string;
                type: string;
            };
            header?: never;
            path: {
                id: components["parameters"]["UserId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Revoked */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            400: components["responses"]["ValidationError"];
            403: components["responses"]["Forbidden"];
        };
    };
    listPublicActivities: {
        parameters: {
            query?: {
                page?: number;
                pageSize?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Scheduled/finished activities */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActivityListResponse"];
                };
            };
        };
    };
    getPublicActivity: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["ActivityId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Activity */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActivityResponse"];
                };
            };
            404: components["responses"]["NotFound"];
        };
    };
    createActivityRegistration: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["ActivityId"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ActivityRegistrationCreate"];
            };
        };
        responses: {
            /** @description Registration created */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActivityRegistrationResponse"];
                };
            };
            400: components["responses"]["ValidationError"];
            404: components["responses"]["NotFound"];
            409: components["responses"]["Conflict"];
        };
    };
    listPublicContents: {
        parameters: {
            query?: {
                category?: string;
                /** @description Case-insensitive match on title/summary/body */
                keyword?: string;
                page?: number;
                pageSize?: number;
                /** @description YYYY-MM filter on published_at */
                publishedMonth?: string;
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
    getPublicMedia: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["MediaId"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Image bytes */
            200: {
                headers: {
                    "Cache-Control"?: string;
                    "Content-Type"?: string;
                    [name: string]: unknown;
                };
                content?: never;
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
