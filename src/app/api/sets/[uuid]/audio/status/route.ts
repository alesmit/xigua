import { getCurrentUser } from "@/lib/auth";
import { getAudioState, getSet } from "@/lib/sets";

// Where the audio of a set the user owns stands, as JSON. The set page and
// the sets list ask this every two seconds while a set is generating. It is
// a route handler, not a server action, because Next sends a client's
// actions one at a time: polls would queue behind a save or an AI request
// and hold up the next click.
export async function GET(_request: Request, { params }: RouteContext<"/api/sets/[uuid]/audio/status">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Not signed in", { status: 401 });

  const { uuid } = await params;
  const set = await getSet(user, uuid);
  if (!set) return new Response("Not found", { status: 404 });

  return Response.json(await getAudioState(set), { headers: { "Cache-Control": "private, no-store" } });
}
