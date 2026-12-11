import { CheckinScreen } from "@/features/public/checkin-screen";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CheckinScreen id={id} />;
}
