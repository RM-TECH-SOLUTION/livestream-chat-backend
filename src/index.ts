import { ChatRoom } from "./ChatRoom";

export { ChatRoom };

interface WorkerEnv extends Env {
	CHAT_ROOM: DurableObjectNamespace<ChatRoom>;
}

export default {
	async fetch(request: Request, env: WorkerEnv): Promise<Response> {
		const url = new URL(request.url);

		if (request.method === "GET" && url.pathname === "/") {
			return new Response("Livestream Chat API");
		}

		if (request.method === "GET" && url.pathname === "/ws") {
			const upgradeHeader = request.headers.get("Upgrade");
			if (upgradeHeader?.toLowerCase() !== "websocket") {
				return new Response("Expected Upgrade: websocket", { status: 426 });
			}

			const streamId = url.searchParams.get("streamId")?.trim();
			const username = url.searchParams.get("username")?.trim();

			if (!streamId || !username) {
				return new Response("streamId and username are required", {
					status: 400,
				});
			}

			const id = env.CHAT_ROOM.idFromName(streamId);
			const stub = env.CHAT_ROOM.get(id);
			return stub.fetch(request);
		}

		return new Response("Not Found", { status: 404 });
	},
} satisfies ExportedHandler<WorkerEnv>;
