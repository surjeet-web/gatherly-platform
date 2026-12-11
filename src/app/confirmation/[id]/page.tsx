import { ConfirmationScreen } from "@/features/public/confirmation-screen";
export const metadata = { title: "Registration confirmed" };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <ConfirmationScreen id={id} />; }
