import { EventWorkspaceView } from "@/features/events/event-workspace-view";
export default async function EventPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <EventWorkspaceView id={id} view="participants" />; }
