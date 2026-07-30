import { DurableObject } from "cloudflare:workers";
import type {
	BroadcastMessage,
	ChatMessage,
	OutgoingWebSocketMessage,
} from "./types";
import {
	createErrorMessage,
	createSystemMessage,
	createTimestamp,
	isChatMessage,
	safeJsonParse,
} from "./utils";

export class ChatRoom extends DurableObject<Env> {
	private clients = new Map<WebSocket, string>();
	private messageHistory: BroadcastMessage[] = [];

	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
	}

	async fetch(request: Request): Promise<Response> {
		const upgradeHeader = request.headers.get("Upgrade");
		if (upgradeHeader?.toLowerCase() !== "websocket") {
			return new Response("Expected Upgrade: websocket", { status: 426 });
		}

		const url = new URL(request.url);
		const username = url.searchParams.get("username")?.trim();

		if (!username) {
			return new Response(JSON.stringify(createErrorMessage("username is required")), {
				status: 400,
				headers: { "content-type": "application/json" },
			});
		}

		const sockets = new WebSocketPair();
		const clientSocket = sockets[0];
		const serverSocket = sockets[1];
		serverSocket.accept();

		this.clients.set(serverSocket, username);
		this.sendHistory(serverSocket);
		this.send(serverSocket, createSystemMessage(`Welcome ${username}`));
		this.broadcast(createSystemMessage(`${username} joined the chat`));
		this.broadcastOnlineUsers();

		let disconnected = false;
		const handleDisconnect = (): void => {
			if (disconnected) {
				return;
			}
			disconnected = true;
			if (this.clients.delete(serverSocket)) {
				this.broadcast(createSystemMessage(`${username} left`));
				this.broadcastOnlineUsers();
			}
		};

		serverSocket.addEventListener("message", (event: MessageEvent): void => {
			const rawData = event.data;
			if (typeof rawData !== "string") {
				return;
			}

			const parsed = safeJsonParse(rawData);
			if (!isChatMessage(parsed)) {
				return;
			}

			this.handleIncomingChatMessage(username, parsed);
		});

		serverSocket.addEventListener("close", (): void => {
			handleDisconnect();
		});

		serverSocket.addEventListener("error", (): void => {
			handleDisconnect();
		});

		return new Response(null, {
			status: 101,
			webSocket: clientSocket,
		});
	}

	private handleIncomingChatMessage(username: string, data: ChatMessage): void {
		const outgoingMessage: BroadcastMessage = {
			type: "message",
			username,
			message: data.message,
			timestamp: createTimestamp(),
		};

		this.messageHistory.push(outgoingMessage);
		if (this.messageHistory.length > 100) {
			this.messageHistory.splice(0, this.messageHistory.length - 100);
		}

		this.broadcast(outgoingMessage);
	}

	private broadcast(data: OutgoingWebSocketMessage): void {
		for (const socket of this.clients.keys()) {
			this.send(socket, data);
		}
	}

	private broadcastOnlineUsers(): void {
		this.broadcast({
			type: "online",
			count: this.clients.size,
		});
	}

	private sendHistory(socket: WebSocket): void {
		for (const message of this.messageHistory) {
			this.send(socket, message);
		}
	}

	private send(socket: WebSocket, data: OutgoingWebSocketMessage): void {
		try {
			socket.send(JSON.stringify(data));
		} catch {
			// Ignore send failures for closed or broken sockets.
		}
	}
}
