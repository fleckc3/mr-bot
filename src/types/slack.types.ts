import { WebAPICallResult } from '@slack/web-api';

export interface MessageHistoryResponse extends WebAPICallResult {
    latest?: string;
    messages?: Array<{
        type?: string;
        subtype?: string;
        text?: string;
        user?: string;
        ts?: string;
        blocks?: unknown[];
        attachments?: unknown[];
    }>;
    has_more?: boolean;
    response_metadata?: { next_cursor?: string };
}

export interface Message {
    type?: string;
    subtype?: string;
    text?: string;
    user?: string;
    ts?: string;
    team?: string;
    bot_id?: string;
    blocks?: any[];
    attachments?: any[];
}

export interface User {
    type: string;
    user_id: string;
}
