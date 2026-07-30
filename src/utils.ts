import type {
	ChatMessage,
	ErrorMessage,
	ISO8601Timestamp,
	JoinMessage,
	SystemMessage,
} from "./types";

/**
 * Parse JSON safely without throwing on malformed input.
 */
export function safeJsonParse(text: string): unknown | null {
	try {
		return JSON.parse(text) as unknown;
	} catch {
		return null;
	}
}

/**
 * Create an ISO-8601 timestamp string.
 */
export function createTimestamp(): ISO8601Timestamp {
	return new Date().toISOString();
}

export function createSystemMessage(message: string): SystemMessage {
	return {
		type: "system",
		message,
	};
}

export function createErrorMessage(message: string): ErrorMessage {
	return {
		type: "error",
		message,
	};
}

export function isJoinMessage(data: unknown): data is JoinMessage {
	if (typeof data !== "object" || data === null) {
		return false;
	}

	const candidate = data as Record<string, unknown>;
	return candidate.type === "join" && typeof candidate.username === "string";
}

export function isChatMessage(data: unknown): data is ChatMessage {
	if (typeof data !== "object" || data === null) {
		return false;
	}

	const candidate = data as Record<string, unknown>;
	return (
		(candidate.type === "message" || candidate.type === "chat") &&
		typeof candidate.message === "string"
	);
}
