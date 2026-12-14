// Generated from packages/contracts/openapi.yaml by tools/generate-contract.mjs.

// Edit the upstream contract and regenerate this public API projection.

export interface paths {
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
        ActivityListResponse: {
            data?: components["schemas"]["Activity"][];
            meta?: components["schemas"]["PaginationMeta"];
            /** Format: uuid */
            requestId?: string;
        };
        ActivityRegistrationCreate: {
            testContact: string;
            testName: string;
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
        PaginationMeta: {
            page: number;
            pageSize: number;
            total: number;
        };
        PublicContent: {
            blocks?: components["schemas"]["ContentBlock"][] | null;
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
        /** @description Version, transition or idempotency conflict */
        Conflict: {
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
        MediaId: string;
    };
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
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

export const apiPaths = {
  "listPublicContents": "/v1/public/contents",
  "getPublicContent": "/v1/public/contents/{id}",
  "createTestInquiry": "/v1/public/test-inquiries",
  "listPublicActivities": "/v1/public/activities",
  "getPublicActivity": "/v1/public/activities/{id}",
  "createActivityRegistration": "/v1/public/activities/{id}/registrations",
  "getPublicMedia": "/v1/public/media/{id}"
} as const

export const apiHeaders = {
  "idempotencyKey": "Idempotency-Key",
  "idempotentReplay": "Idempotent-Replay"
} as const

export const contentTypes = [
  "school",
  "academics",
  "outcomes",
  "campus",
  "student_union",
  "news",
  "admissions",
  "contact"
] as const

export const errorCodes = [
  "VALIDATION_FAILED",
  "UNAUTHENTICATED",
  "AUTH_FAILED",
  "FORBIDDEN",
  "SELF_REVIEW_FORBIDDEN",
  "CSRF_INVALID",
  "NOT_FOUND",
  "VERSION_CONFLICT",
  "INVALID_TRANSITION",
  "IDEMPOTENCY_CONFLICT",
  "CONFLICT",
  "RATE_LIMITED",
  "INTERNAL_ERROR"
] as const

export const inquiryKinds = [
  "consultation",
  "visit"
] as const

export const inquiryLimits = {
  "testName": 40,
  "testContact": 100,
  "message": 500
} as const
