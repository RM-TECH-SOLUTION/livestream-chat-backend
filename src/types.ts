export type ISO8601Timestamp = string;

/**
 * Sent by a client immediately after connecting.
 */
export interface JoinMessage {
	type: "join";
	username: string;
}

/**
 * Sent by a client when posting a chat message.
 */
export interface ChatMessage {
	type: "message" | "chat";
	message: string;
}

/**
 * Sent by server for room lifecycle and informational updates.
 */
export interface SystemMessage {
	type: "system";
	message: string;
}

/**
 * Sent by server when broadcasting a user chat event to all clients.
 */
export interface BroadcastMessage {
	type: "message";
	username: string;
	message: string;
	timestamp: ISO8601Timestamp;
}

/**
 * Sent by server whenever online user count changes.
 */
export interface OnlineUsersMessage {
	type: "online";
	count: number;
}

/**
 * Sent by server when a client request is invalid.
 */
export interface ErrorMessage {
	type: "error";
	message: string;
}

/**
 * Messages accepted from clients over WebSocket.
 */
export type IncomingWebSocketMessage = JoinMessage | ChatMessage;

/**
 * Messages emitted by the Durable Object to clients over WebSocket.
 */
export type OutgoingWebSocketMessage =
	| SystemMessage
	| BroadcastMessage
	| OnlineUsersMessage
	| ErrorMessage;

/**
 * State associated with an active connected user.
 */
export interface ConnectedUser {
	username: string;
	joinedAt: ISO8601Timestamp;
}

/**
 * In-memory room state for a single streamId Durable Object instance.
 * No persistent storage is used.
 */
export interface ChatRoomState {
	streamId: string;
	connections: Map<WebSocket, ConnectedUser>;
	messageHistory: BroadcastMessage[];
}
